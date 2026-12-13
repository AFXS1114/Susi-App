import {
  collection,
  onSnapshot,
  query,
  where,
  doc,
  setDoc,
  serverTimestamp,
} from '@react-native-firebase/firestore';
import type { Firestore } from '@react-native-firebase/firestore';

import type { Result, Occupant, Centavos, SnapshotMeta, AppError } from '../contracts/entities';
import { initializeFirebase } from '../services/firebase';

export interface OccupantsRepo {
  watchOccupantsByRoom(
    roomId: string,
    cb: (occupants: Occupant[], meta: SnapshotMeta) => void
  ): () => void;
  addOccupant(input: {
    roomId: string;
    fullName: string;
    mobile: string;
    emergencyContact?: string;
    moveInDate: string;
    lease: {
      lengthMonths?: 6 | 12 | number;
      rentCentavos: Centavos;
      dueDay: number;
      depositCentavos: Centavos;
    };
    consent: { accepted: boolean; version: string };
  }): Promise<Result<{ occupantId: string; leaseId: string; billId: string }>>;
}

export class OccupantsRepoImpl implements OccupantsRepo {
  private db: Firestore;
  private landlordUid: string;

  constructor(landlordUid: string) {
    const services = initializeFirebase();
    this.db = services.firestore;
    this.landlordUid = landlordUid;
  }

  watchOccupantsByRoom(
    roomId: string,
    cb: (occupants: Occupant[], meta: SnapshotMeta) => void
  ): () => void {
    const occupantsRef = collection(this.db, 'landlords', this.landlordUid, 'occupants');

    // A single-field equality query needs no composite index (the declared
    // index is roomId CONTAINING + moveOutDate ASCENDING, which does not
    // cover `where(moveOutDate == null)` + orderBy). Querying by roomId
    // limits the read to this room's documents; active ones (no moveOutDate)
    // are kept client-side.
    const unsubscribe = onSnapshot(
      query(occupantsRef, where('roomId', '==', roomId)),
      (snapshot) => {
        const occupants: Occupant[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          // Keep only occupants of this room who have not moved out.
          if (data.roomId === roomId && data.moveOutDate == null) {
            occupants.push({
              roomId: data.roomId as string,
              fullName: data.fullName as string,
              mobile: data.mobile as string,
              emergencyContact: (data.emergencyContact as string | undefined) ?? undefined,
              moveInDate: data.moveInDate as string,
              moveOutDate: (data.moveOutDate as string | undefined) ?? undefined,
              consentAt: data.consentAt as Occupant['consentAt'],
              consentVersion: data.consentVersion as string,
              createdAt: data.createdAt as Occupant['createdAt'],
            });
          }
        });
        cb(occupants, {
          fromCache: snapshot.metadata.fromCache,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
        });
      },
      () => {
        console.warn('OccupantsRepo.watchOccupantsByRoom: listener error');
        cb([], { fromCache: true, hasPendingWrites: false });
      }
    );

    return unsubscribe;
  }

  watchActiveOccupants(cb: (occupants: Occupant[], meta: SnapshotMeta) => void): () => void {
    const occupantsRef = collection(this.db, 'landlords', this.landlordUid, 'occupants');

    const unsubscribe = onSnapshot(
      occupantsRef,
      (snapshot) => {
        const occupants: Occupant[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.moveOutDate == null) {
            occupants.push({
              roomId: data.roomId as string,
              fullName: data.fullName as string,
              mobile: data.mobile as string,
              emergencyContact: (data.emergencyContact as string | undefined) ?? undefined,
              moveInDate: data.moveInDate as string,
              moveOutDate: (data.moveOutDate as string | undefined) ?? undefined,
              consentAt: data.consentAt as Occupant['consentAt'],
              consentVersion: data.consentVersion as string,
              createdAt: data.createdAt as Occupant['createdAt'],
            });
          }
        });
        cb(occupants, {
          fromCache: snapshot.metadata.fromCache,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
        });
      },
      () => {
        console.warn('OccupantsRepo.watchActiveOccupants: listener error');
        cb([], { fromCache: true, hasPendingWrites: false });
      }
    );

    return unsubscribe;
  }

  async addOccupant(input: {
    roomId: string;
    fullName: string;
    mobile: string;
    emergencyContact?: string;
    moveInDate: string;
    lease: {
      lengthMonths?: 6 | 12 | number;
      rentCentavos: Centavos;
      dueDay: number;
      depositCentavos: Centavos;
    };
    consent: { accepted: boolean; version: string };
  }): Promise<Result<{ occupantId: string; leaseId: string; billId: string }>> {
    try {
      if (!input.consent.accepted) {
        return {
          data: null,
          error: {
            code: 'rejected_write',
            message: 'Consent is required to add an occupant.',
            retryable: false,
          },
        };
      }

      // NOTE: the occupant, lease, and first bill CANNOT be one writeBatch.
      // The Security Rules enforce referential integrity with `exists()`
      // (pre-batch state): a lease requires the occupant to already exist, and
      // the bill requires the lease to already exist. So we commit sequentially.
      // If a later step fails, the earlier document is left behind (owner-
      // scoped and harmless to reads); the user can retry and a future
      // maintenance pass can reconcile orphans.

      // 1. Occupant (auto id). `emergencyContact` is omitted when absent
      //    (the rules allowlist rejects keys we do not intend to write).
      const occupantRef = doc(collection(this.db, 'landlords', this.landlordUid, 'occupants'));
      const occupantId = occupantRef.id;

      const occupantPayload: Record<string, unknown> = {
        roomId: input.roomId,
        fullName: input.fullName,
        mobile: input.mobile,
        moveInDate: input.moveInDate,
        consentAt: serverTimestamp(),
        consentVersion: input.consent.version,
        createdAt: serverTimestamp(),
      };
      if (input.emergencyContact !== undefined) {
        occupantPayload.emergencyContact = input.emergencyContact;
      }
      await setDoc(occupantRef, occupantPayload);

      // 2. Lease (deterministic client id so the bill id is stable).
      //    `depositReceivedCentavos` is omitted on create: a pending deposit
      //    is "absent", and the rules reject null money values.
      const leaseRef = doc(this.db, 'landlords', this.landlordUid, 'leases', `lease-${occupantId}`);
      const leaseId = leaseRef.id;
      const dueDate = this.computeDueDate(input.moveInDate, input.lease.dueDay);
      const endDate = this.computeEndDate(input.moveInDate, input.lease.lengthMonths ?? 12);

      await setDoc(leaseRef, {
        occupantId,
        roomId: input.roomId,
        startDate: input.moveInDate,
        endDate,
        rentCentavos: input.lease.rentCentavos,
        dueDay: input.lease.dueDay,
        depositCentavos: input.lease.depositCentavos,
        createdAt: serverTimestamp(),
      });

      // 3. First bill. Deterministic id `{leaseId}_{period}`; totals sum;
      //    paidCentavos starts at 0.
      const period = this.getCurrentPeriod(input.moveInDate);
      const billId = `${leaseId}_${period}`;
      const billRef = doc(this.db, 'landlords', this.landlordUid, 'bills', billId);
      await setDoc(billRef, {
        leaseId,
        roomId: input.roomId,
        period,
        dueDate,
        rentCentavos: input.lease.rentCentavos,
        electricityCentavos: 0,
        waterCentavos: 0,
        totalCentavos: input.lease.rentCentavos,
        paidCentavos: 0,
      });

      return { data: { occupantId, leaseId, billId }, error: null };
    } catch (error) {
      return {
        data: null,
        error: this.mapFirestoreError(error, 'Could not add occupant. Check your connection.'),
      };
    }
  }

  // ------------------------------------------------------------------

  private getCurrentPeriod(moveInDate: string): string {
    // Period is YYYY-MM based on move-in date.
    return moveInDate.substring(0, 7);
  }

  private computeDueDate(moveInDate: string, dueDay: number): string {
    const year = this.parsePart(moveInDate, 0);
    const month = this.parsePart(moveInDate, 1);
    // Due date is in the month after move-in, on the dueDay (capped to 28).
    let dueYear = year;
    let dueMonth = month + 1;
    if (dueMonth > 12) {
      dueMonth = 1;
      dueYear += 1;
    }
    const day = Math.min(dueDay, 28);
    return `${dueYear}-${String(dueMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  private computeEndDate(startDate: string, lengthMonths: number): string {
    const year = this.parsePart(startDate, 0);
    const month = this.parsePart(startDate, 1);
    let endYear = year;
    let endMonth = month + lengthMonths;
    while (endMonth > 12) {
      endMonth -= 12;
      endYear += 1;
    }
    return `${endYear}-${String(endMonth).padStart(2, '0')}-01`;
  }

  private parsePart(isoDate: string, index: 0 | 1): number {
    const parts = isoDate.split('-').map(Number);
    const value = parts[index];
    if (value === undefined || Number.isNaN(value)) {
      throw new Error('Invalid ISO date');
    }
    return value;
  }

  private mapFirestoreError(error: unknown, fallbackMessage: string): AppError {
    const message = error instanceof Error ? error.message : '';
    if (
      message.includes('PERMISSION_DENIED') ||
      message.includes('insufficient permissions') ||
      message.includes('failed precondition')
    ) {
      return { code: 'rejected_write', retryable: false, message: fallbackMessage };
    }
    return { code: 'network', message: fallbackMessage };
  }
}
