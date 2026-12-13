import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  serverTimestamp,
} from '@react-native-firebase/firestore';
import type { Firestore, Timestamp } from '@react-native-firebase/firestore';
import { initializeFirebase } from '../services/firebase';

import type { Result, Room, SnapshotMeta, Centavos, AppError } from '../contracts/entities';

// Room as stored in Firestore. `id` is the document key and is added by the
// repo layer; the `Room` entity in the contract is the payload without it.
export interface StoredRoom extends Room {
  id: string;
}

export interface RoomsRepo {
  watchRooms(cb: (rooms: StoredRoom[], meta: SnapshotMeta) => void): () => void;
  createRoom(input: {
    label: string;
    propertyLabel?: string;
    defaultRentCentavos?: Centavos;
  }): Promise<Result<string>>;
  updateRoom(
    roomId: string,
    input: {
      label?: string;
      propertyLabel?: string;
      defaultRentCentavos?: Centavos;
      archivedAt?: Timestamp;
    }
  ): Promise<Result<void>>;
  archiveRoom(roomId: string): Promise<Result<void>>;
}

export class RoomsRepoImpl implements RoomsRepo {
  private db: Firestore;
  private landlordUid: string;

  constructor(landlordUid: string, db: Firestore) {
    this.db = db;
    this.landlordUid = landlordUid;
  }

  static create(landlordUid: string): RoomsRepoImpl {
    const { firestore } = initializeFirebase();
    return new RoomsRepoImpl(landlordUid, firestore);
  }

  watchRooms(cb: (rooms: StoredRoom[], meta: SnapshotMeta) => void): () => void {
    // No composite where+orderBy: a `where(archivedAt == null)` combined with
    // `orderBy(createdAt)` would require a composite index that is not declared
    // in firebase/firestore.indexes.json. Filter and sort client-side instead.
    const roomsRef = collection(this.db, 'landlords', this.landlordUid, 'rooms');

    const unsubscribe = onSnapshot(
      roomsRef,
      (snapshot) => {
        const rooms: StoredRoom[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          // Archived rooms are excluded here (archived rooms are never
          // deleted, so the listener also covers un-archiving).
          if (data.archivedAt == null) {
            rooms.push({
              id: docSnap.id,
              label: data.label as string,
              propertyLabel: (data.propertyLabel as string | undefined) ?? undefined,
              defaultRentCentavos: (data.defaultRentCentavos as Centavos | undefined) ?? undefined,
              archivedAt: data.archivedAt ?? undefined,
              createdAt: data.createdAt as Timestamp,
            });
          }
        });
        rooms.sort((a, b) => {
          const at = this.timestampToMillis(a.createdAt);
          const bt = this.timestampToMillis(b.createdAt);
          return bt - at;
        });
        cb(rooms, {
          fromCache: snapshot.metadata.fromCache,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
        });
      },
      (error: unknown) => {
        // Never log the error payload itself (it may echo personal data from
        // rule failures); a generic message only.
        console.warn('RoomsRepo.watchRooms: listener error');
        cb([], { fromCache: true, hasPendingWrites: false });
      }
    );

    return unsubscribe;
  }

  async createRoom(input: {
    label: string;
    propertyLabel?: string;
    defaultRentCentavos?: Centavos;
  }): Promise<Result<string>> {
    try {
      const roomsRef = collection(this.db, 'landlords', this.landlordUid, 'rooms');
      // The Security Rules allowlist keys; optional fields are OMITTED, not
      // written as null, because `hasOnly` + type guards reject null values.
      const payload: Record<string, unknown> = {
        label: input.label,
        createdAt: serverTimestamp(),
      };
      if (input.propertyLabel !== undefined) {
        payload.propertyLabel = input.propertyLabel;
      }
      if (input.defaultRentCentavos !== undefined) {
        payload.defaultRentCentavos = input.defaultRentCentavos;
      }
      const docRef = await addDoc(roomsRef, payload);
      return { data: docRef.id, error: null };
    } catch (error) {
      return {
        data: null,
        error: this.mapFirestoreError(error, 'Could not create room. Check your connection.'),
      };
    }
  }

  async updateRoom(
    roomId: string,
    input: {
      label?: string;
      propertyLabel?: string;
      defaultRentCentavos?: Centavos;
      archivedAt?: Timestamp;
    }
  ): Promise<Result<void>> {
    try {
      const roomRef = doc(this.db, 'landlords', this.landlordUid, 'rooms', roomId);
      const updateData: Record<string, unknown> = {};
      if (input.label !== undefined) updateData.label = input.label;
      if (input.propertyLabel !== undefined) updateData.propertyLabel = input.propertyLabel;
      if (input.defaultRentCentavos !== undefined) {
        updateData.defaultRentCentavos = input.defaultRentCentavos;
      }
      if (input.archivedAt !== undefined) updateData.archivedAt = input.archivedAt;
      await updateDoc(roomRef, updateData);
      return { data: undefined, error: null };
    } catch (error) {
      return {
        data: null,
        error: this.mapFirestoreError(error, 'Could not update room. Check your connection.'),
      };
    }
  }

  async archiveRoom(roomId: string): Promise<Result<void>> {
    try {
      const roomRef = doc(this.db, 'landlords', this.landlordUid, 'rooms', roomId);
      await updateDoc(roomRef, { archivedAt: serverTimestamp() });
      return { data: undefined, error: null };
    } catch (error) {
      return {
        data: null,
        error: this.mapFirestoreError(error, 'Could not archive room. Check your connection.'),
      };
    }
  }

  // ------------------------------------------------------------------

  private timestampToMillis(value: Timestamp | string | undefined): number {
    if (value == null) return 0;
    if (typeof value === 'string') return Date.parse(value);
    if (typeof value.toMillis === 'function') return value.toMillis();
    return 0;
  }

  private mapFirestoreError(error: unknown, fallbackMessage: string): AppError {
    // Generic client errors only (spec Rule 6): never expose rule failure
    // details or personal data.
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
