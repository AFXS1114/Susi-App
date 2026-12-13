import { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { RoomsRepoImpl, type RoomsRepo, type StoredRoom } from '../repos/rooms.repo';
import { OccupantsRepoImpl } from '../repos/occupants.repo';
import type { Result, RoomStatus, SnapshotMeta, Centavos, Occupant } from '../contracts/entities';

// Room with the on-device-computed fields the Rooms UI needs.
// `dueDate` stays undefined until the P2 lease+bill join lands;
// `status` becomes 'upcoming' when an active occupant exists and 'vacant' otherwise.
export interface Room extends StoredRoom {
  occupantName?: string;
  dueDate?: string;
  status: RoomStatus;
}

type ViewStatus = 'loading' | 'ready' | 'empty' | 'error';

function computeRoomStatus(occupant?: Occupant): RoomStatus {
  if (occupant) {
    return 'upcoming';
  }
  return 'vacant';
}

// Module-level repo cache so the listener is not re-created between
// screens (single instance per signed-in landlord).
let repoInstance: RoomsRepo | null = null;
let repoUid: string | null = null;
let occupantsRepoInstance: OccupantsRepoImpl | null = null;
let occupantsRepoUid: string | null = null;

function ensureRepo(uid: string): RoomsRepo {
  if (!repoInstance || repoUid !== uid) {
    repoInstance = RoomsRepoImpl.create(uid);
    repoUid = uid;
  }
  return repoInstance;
}

function ensureOccupantsRepo(uid: string): OccupantsRepoImpl {
  if (!occupantsRepoInstance || occupantsRepoUid !== uid) {
    occupantsRepoInstance = new OccupantsRepoImpl(uid);
    occupantsRepoUid = uid;
  }
  return occupantsRepoInstance;
}

export interface UseRoomsResult {
  rooms: Room[];
  status: ViewStatus;
  syncState: SnapshotMeta;
  createRoom: (input: {
    label: string;
    propertyLabel?: string;
    defaultRentCentavos?: Centavos;
  }) => Promise<Result<string>>;
  updateRoom: (
    roomId: string,
    input: {
      label?: string;
      propertyLabel?: string;
      defaultRentCentavos?: Centavos;
      archivedAt?: import('@react-native-firebase/firestore').Timestamp;
    }
  ) => Promise<Result<void>>;
  archiveRoom: (roomId: string) => Promise<Result<void>>;
}

export function useRooms(): UseRoomsResult {
  const { auth } = useAuth();
  const [rawRooms, setRawRooms] = useState<StoredRoom[]>([]);
  const [activeOccupants, setActiveOccupants] = useState<Occupant[]>([]);
  const [status, setStatus] = useState<ViewStatus>('loading');
  const [syncState, setSyncState] = useState<SnapshotMeta>({
    fromCache: false,
    hasPendingWrites: false,
  });

  useEffect(() => {
    if (auth.status !== 'signedIn') {
      return undefined;
    }

    const uid = auth.uid;
    const repo = ensureRepo(uid);
    const occupantsRepo = ensureOccupantsRepo(uid);

    const unsubRooms = repo.watchRooms((data, meta) => {
      setRawRooms(data);
      setSyncState(meta);
      setStatus(data.length === 0 ? 'empty' : 'ready');
    });

    const unsubOccupants = occupantsRepo.watchActiveOccupants((data) => {
      setActiveOccupants(data);
    });

    return () => {
      unsubRooms();
      unsubOccupants();
    };
  }, [auth]);

  const rooms = useMemo<Room[]>(() => {
    const occupantByRoom = new Map<string, Occupant>();
    for (const occ of activeOccupants) {
      if (!occupantByRoom.has(occ.roomId)) {
        occupantByRoom.set(occ.roomId, occ);
      }
    }
    return rawRooms.map((r) => {
      const occ = occupantByRoom.get(r.id);
      return {
        ...r,
        occupantName: occ?.fullName,
        status: computeRoomStatus(occ),
      };
    });
  }, [rawRooms, activeOccupants]);

  const createRoom = useCallback(
    async (input: {
      label: string;
      propertyLabel?: string;
      defaultRentCentavos?: Centavos;
    }): Promise<Result<string>> => {
      if (auth.status !== 'signedIn') {
        return { data: null, error: { code: 'unknown', message: 'Sign in required.' } };
      }
      return ensureRepo(auth.uid).createRoom(input);
    },
    [auth]
  );

  const updateRoom = useCallback(
    async (
      roomId: string,
      input: {
        label?: string;
        propertyLabel?: string;
        defaultRentCentavos?: Centavos;
        archivedAt?: import('@react-native-firebase/firestore').Timestamp;
      }
    ): Promise<Result<void>> => {
      if (auth.status !== 'signedIn') {
        return { data: null, error: { code: 'unknown', message: 'Sign in required.' } };
      }
      return ensureRepo(auth.uid).updateRoom(roomId, input);
    },
    [auth]
  );

  const archiveRoom = useCallback(
    async (roomId: string): Promise<Result<void>> => {
      if (auth.status !== 'signedIn') {
        return { data: null, error: { code: 'unknown', message: 'Sign in required.' } };
      }
      return ensureRepo(auth.uid).archiveRoom(roomId);
    },
    [auth]
  );

  const signedOut = auth.status !== 'signedIn';
  if (signedOut) {
    // Signed-out render pass: report an empty, idle view so callers see a
    // stable shape without the effect resetting state.
    return {
      rooms: [],
      status: 'empty',
      syncState: { fromCache: false, hasPendingWrites: false },
      createRoom,
      updateRoom,
      archiveRoom,
    };
  }

  return {
    rooms,
    status,
    syncState,
    createRoom,
    updateRoom,
    archiveRoom,
  };
}
