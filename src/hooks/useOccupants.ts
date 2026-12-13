import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { OccupantsRepoImpl, type OccupantsRepo } from '../repos/occupants.repo';
import type { Result, Occupant, SnapshotMeta, Centavos } from '../contracts/entities';

type ViewStatus = 'loading' | 'ready' | 'empty' | 'error';

// Module-level repo cache (single instance per signed-in landlord).
let repoInstance: OccupantsRepo | null = null;
let repoUid: string | null = null;

function ensureRepo(uid: string): OccupantsRepo {
  if (!repoInstance || repoUid !== uid) {
    repoInstance = new OccupantsRepoImpl(uid);
    repoUid = uid;
  }
  return repoInstance;
}

export interface UseOccupantsResult {
  occupants: Occupant[];
  status: ViewStatus;
  syncState: SnapshotMeta;
  addOccupant: (input: {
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
  }) => Promise<Result<{ occupantId: string; leaseId: string; billId: string }>>;
}

export function useOccupants(roomId: string): UseOccupantsResult {
  const { auth } = useAuth();
  const [occupants, setOccupants] = useState<Occupant[]>([]);
  const [loadedRoomId, setLoadedRoomId] = useState<string>('');
  const [status, setStatus] = useState<ViewStatus>('loading');
  const [syncState, setSyncState] = useState<SnapshotMeta>({
    fromCache: false,
    hasPendingWrites: false,
  });

  useEffect(() => {
    if (auth.status !== 'signedIn' || roomId === '') {
      // No active room / not signed in: nothing to subscribe to. The values
      // returned by the hook are derived at render time (see below), so no
      // state reset happens in the effect body.
      return undefined;
    }

    const uid = auth.uid;
    const repo = ensureRepo(uid);

    let active = true;
    const unsubscribe = repo.watchOccupantsByRoom(roomId, (data, meta) => {
      if (!active) return;
      setOccupants(data);
      setLoadedRoomId(roomId);
      setSyncState(meta);
      setStatus(data.length === 0 ? 'empty' : 'ready');
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [auth, roomId]);

  const addOccupant = useCallback(
    async (input: {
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
    }): Promise<Result<{ occupantId: string; leaseId: string; billId: string }>> => {
      if (auth.status !== 'signedIn') {
        return { data: null, error: { code: 'unknown', message: 'Sign in required.' } };
      }
      return ensureRepo(auth.uid).addOccupant(input);
    },
    [auth]
  );

  const idle = auth.status !== 'signedIn' || roomId === '';
  if (idle) {
    return {
      occupants: [],
      status: 'empty',
      syncState: { fromCache: false, hasPendingWrites: false },
      addOccupant,
    };
  }

  if (loadedRoomId !== roomId) {
    return {
      occupants: [],
      status: 'loading',
      syncState: { fromCache: false, hasPendingWrites: false },
      addOccupant,
    };
  }

  return { occupants, status, syncState, addOccupant };
}
