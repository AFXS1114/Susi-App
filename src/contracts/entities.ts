/**
 * Susi domain contracts (spec 0A.4).
 *
 * These are the single source of truth for entity shapes, repository
 * interfaces, and View props. Builder, UI Designer, and Tester all code
 * against these. Money is INTEGER CENTAVOS. Dates are ISO-8601 strings or
 * Firestore Timestamps. Currency: PHP. Time zone: Asia/Manila.
 */
import type { Timestamp } from '@react-native-firebase/firestore';

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

/** Money in integer centavos (e.g. 350000 = ₱3,500). Never floats. */
export type Centavos = number;

export function formatPeso(centavos: Centavos): string {
  const sign = centavos < 0 ? '-' : '';
  const pesos = Math.floor(Math.abs(centavos) / 100);
  const remainder = Math.abs(centavos) % 100;
  return `${sign}₱${pesos.toLocaleString('en-PH')}${
    remainder === 0 ? '' : `.${String(remainder).padStart(2, '0')}`
  }`;
}

// ---------------------------------------------------------------------------
// Entities (mirror Section 4 data model)
// ---------------------------------------------------------------------------

export interface LandlordSettings {
  electricityRateCentavos: Centavos;
  waterRateCentavos: Centavos;
  language: 'en' | 'fil';
}

export interface Landlord {
  createdAt: Timestamp | string;
  settings: LandlordSettings;
  /** Set when the landlord requests account + data deletion (Section 4). */
  deletionRequestedAt?: Timestamp | string;
}

export interface Room {
  /** Firestore document id under `rooms/{id}`. */
  id: string;
  label: string;
  propertyLabel?: string;
  defaultRentCentavos?: Centavos;
  archivedAt?: Timestamp | string;
  createdAt: Timestamp | string;
}

export interface Occupant {
  roomId: string;
  fullName: string;
  mobile: string;
  emergencyContact?: string;
  moveInDate: string; // ISO date (yyyy-mm-dd)
  moveOutDate?: string; // ISO date
  consentAt: Timestamp | string;
  consentVersion: string;
  createdAt?: Timestamp | string;
}

export interface Lease {
  occupantId: string;
  roomId: string;
  startDate: string; // ISO date
  endDate: string; // ISO date
  rentCentavos: Centavos;
  /** 1..28 (capped to avoid short-month bugs, Section 5). */
  dueDay: number;
  depositCentavos: Centavos;
  depositReceivedCentavos?: Centavos;
  createdAt: Timestamp | string;
}

export type MeterType = 'electricity' | 'water';

export interface Reading {
  roomId: string;
  type: MeterType;
  /** YYYY-MM */
  period: string;
  previousValue: number; // whole number (V1)
  currentValue: number; // whole number (V1)
  rateCentavosPerUnit: Centavos;
  /** Set when the meter was reset/replaced; consumption = currentValue. */
  meterReset?: boolean;
  createdAt: Timestamp | string;
}

export interface Bill {
  /** Id = `{leaseId}_{period}` (deterministic, Section 4). */
  leaseId: string;
  roomId: string;
  period: string; // YYYY-MM
  dueDate: string; // ISO date
  rentCentavos: Centavos;
  electricityCentavos: Centavos;
  waterCentavos: Centavos;
  totalCentavos: Centavos;
  paidCentavos: Centavos;
}

export type PaymentMethod = 'cash' | 'gcash' | 'check' | 'other';

export interface Payment {
  /** Id = client-generated UUID (idempotency key, Section 4). */
  billId: string;
  amountCentavos: Centavos;
  paidAt: Timestamp | string;
  method: PaymentMethod;
  createdAt: Timestamp | string;
  /** Set when the payment is voided (once only, Section 8.10). */
  voidedAt?: Timestamp | string;
}

export type PhotoKind = 'move_in';

export interface PhotoRecord {
  targetId: string; // roomId or occupantId
  kind: PhotoKind;
  storagePath: string;
  createdAt: Timestamp | string;
}

// ---------------------------------------------------------------------------
// Derived statuses (Section 5) - computed on device, never stored
// ---------------------------------------------------------------------------

export type RoomStatus = 'paid' | 'dueSoon' | 'overdue' | 'vacant' | 'upcoming';

export const DUE_SOON_WINDOW_DAYS = 5;

export interface StatusInput {
  balanceCentavos: Centavos;
  dueDate: string; // ISO date
  today: string; // ISO date (Asia/Manila)
  hasActiveOccupant: boolean;
}

export function balanceOf(bill: Pick<Bill, 'totalCentavos' | 'paidCentavos'>): Centavos {
  return bill.totalCentavos - bill.paidCentavos;
}

export function daysLate(dueDate: string, today: string): number {
  const msPerDay = 86_400_000;
  const diff = Date.parse(today) - Date.parse(dueDate);
  return Math.max(0, Math.floor(diff / msPerDay));
}

export function roomStatus(input: StatusInput): RoomStatus {
  if (!input.hasActiveOccupant) return 'vacant';
  const balance = input.balanceCentavos;
  if (balance <= 0) return 'paid';
  if (Date.parse(input.today) > Date.parse(input.dueDate)) return 'overdue';
  const msPerDay = 86_400_000;
  const daysUntilDue = Math.ceil((Date.parse(input.dueDate) - Date.parse(input.today)) / msPerDay);
  if (daysUntilDue <= DUE_SOON_WINDOW_DAYS) return 'dueSoon';
  return 'upcoming';
}

// ---------------------------------------------------------------------------
// Bill computation (Section 5 - integer-only, exact)
// ---------------------------------------------------------------------------

export interface BillComputationInput {
  rentCentavos: Centavos;
  electricity?: {
    previousValue: number;
    currentValue: number;
    rateCentavosPerUnit: Centavos;
    meterReset?: boolean;
  };
  water?: {
    previousValue: number;
    currentValue: number;
    rateCentavosPerUnit: Centavos;
    meterReset?: boolean;
  };
  meterReset?: boolean;
}

export interface BillComputation {
  electricityCentavos: Centavos;
  waterCentavos: Centavos;
  totalCentavos: Centavos;
}

function meterCharge(input: {
  previousValue: number;
  currentValue: number;
  rateCentavosPerUnit: Centavos;
  meterReset?: boolean;
}): Centavos {
  const units = input.meterReset ? input.currentValue : input.currentValue - input.previousValue;
  if (units < 0) throw new Error('Susi: meter reading went backwards (flag a reset)');
  return units * input.rateCentavosPerUnit;
}

/**
 * Spec example that must pass:
 *  electricity 1240 -> 1312 @ 1250 centavos/unit  = 72 units = 90_000
 *  water 85 -> 92 @ 3000 centavos/unit            = 7 units  = 21_000
 *  rent 350_000 -> total 461_000 (₱4,610)
 */
export function computeBill(input: BillComputationInput): BillComputation {
  const electricityCentavos = input.electricity ? meterCharge(input.electricity) : 0;
  const waterCentavos = input.water ? meterCharge(input.water) : 0;
  return {
    electricityCentavos,
    waterCentavos,
    totalCentavos: input.rentCentavos + electricityCentavos + waterCentavos,
  };
}

// ---------------------------------------------------------------------------
// Repository interfaces (spec 0A.4). Screens never import Firestore directly.
// Every method returns an explicit loading/error shape: { data } or { error }.
// ---------------------------------------------------------------------------

export type Result<T> = { data: T; error: null } | { data: null; error: AppError };

export type AppError =
  | { code: 'network'; message: string }
  | { code: 'rejected_write'; message: string; retryable: boolean }
  | { code: 'not_found'; message: string }
  | { code: 'unknown'; message: string };

export interface RoomsRepo {
  /** Live listener of all non-archived rooms for the authenticated landlord. */
  watchRooms(cb: (rooms: Room[], meta: SnapshotMeta) => void): () => void;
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
  /** Archive (rooms are archived, never deleted — Section 8.12). */
  archiveRoom(roomId: string): Promise<Result<void>>;
}

export interface OccupantsRepo {
  watchOccupantsByRoom(
    roomId: string,
    cb: (occupants: Occupant[], meta: SnapshotMeta) => void
  ): () => void;
  /**
   * Creates occupant + lease + first bill in one batch.
   * `consentAt` is set to server time by the rule; without consent the
   * Security Rules reject the write (not just the UI) — spec 5.5.
   */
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

export interface BillingRepo {
  /** Current period bills for the dashboard (limits reads — spec 3). */
  watchCurrentPeriodBills(
    period: string,
    cb: (bills: Bill[], meta: SnapshotMeta) => void
  ): () => void;
  saveReadingAndBill(input: {
    roomId: string;
    leaseId: string;
    period: string;
    rentCentavos: Centavos;
    dueDate: string;
    electricity?: {
      previousValue: number;
      currentValue: number;
      rateCentavosPerUnit: Centavos;
      meterReset?: boolean;
    };
    water?: {
      previousValue: number;
      currentValue: number;
      rateCentavosPerUnit: Centavos;
      meterReset?: boolean;
    };
  }): Promise<Result<{ readingId: string; billId: string }>>;
  /**
   * "Mark Paid" — records the FULL outstanding balance as a payment.
   * Payment doc id is a client-generated UUID (idempotency, Section 4).
   */
  markPaid(bill: Bill, method: PaymentMethod): Promise<Result<{ paymentId: string }>>;
  /**
   * Sync-state snapshot for offline UX (spec 3): fromCache + pendingWrites.
   */
  onSyncState(cb: (state: SyncState) => void): () => void;
}

export interface SnapshotMeta {
  fromCache: boolean;
  hasPendingWrites: boolean;
}

export interface SyncState {
  online: boolean;
  pendingWrites: number;
  fromCache: boolean;
}

// ---------------------------------------------------------------------------
// View props contracts (spec 0A.4: Designer builds Views, Builder wires them)
// Every data View takes plain typed props and receives `status` so it can
// render loading / empty / success / error / offline / rejected states.
// ---------------------------------------------------------------------------

export type ViewDataStatus = 'loading' | 'ready' | 'empty' | 'error';

export interface HomeViewProps {
  status: ViewDataStatus;
  monthLabel: string;
  overdue: { totalCentavos: Centavos; tenantCount: number };
  collected: { totalCentavos: Centavos };
  pending: { totalCentavos: Centavos };
  needsAction: {
    roomLabel: string;
    occupantName: string;
    daysLate: number;
    amountCentavos: Centavos;
  }[];
  occupancy: { filled: number; total: number };
  onSendReminder: (item: HomeViewProps['needsAction'][number]) => void;
  onMarkPaid: (item: HomeViewProps['needsAction'][number]) => void;
  onAddRoom?: () => void;
  onRetry?: () => void;
  onSignOut?: () => void;
  testID?: string;
}

export interface RoomsViewProps {
  status: ViewDataStatus;
  filter: 'all' | 'overdue' | 'dueSoon' | 'vacant';
  /** Optional accessibility/test hook; Views attach it to the root. */
  testID?: string;
  rooms: {
    id: string;
    label: string;
    status: RoomStatus;
    occupantName?: string;
    dueDate?: string;
  }[];
  onFilterChange: (filter: RoomsViewProps['filter']) => void;
  onRoomPress: (roomId: string) => void;
  onAddRoom: () => void;
  onRetry?: () => void;
}

export interface RoomDetailViewProps {
  status: ViewDataStatus;
  room: { id: string; label: string; status: RoomStatus };
  /** Optional accessibility/test hook; Views attach it to the root. */
  testID?: string;
  occupant?: {
    fullName: string;
    mobile: string;
    rentCentavos: Centavos;
    dueDay: number;
    leaseDates: string;
    depositHeld: Centavos;
  };
  paymentHistory: {
    period: string;
    dateLabel: string;
    amountCentavos: Centavos;
    status: RoomStatus | 'voided';
  }[];
  onSendReminder: () => void;
  onMarkPaid: () => void;
  onMoveInPhotos: () => void;
  onMeterReadings: () => void;
  onBack?: () => void;
  onRetry?: () => void;
}

export interface AddOccupantDetailsProps {
  step: 1 | 2 | 3;
  values: {
    fullName: string;
    mobile: string;
    emergencyContact: string;
    roomLabel: string;
    moveInDate: string;
  };
  onChange: (field: keyof AddOccupantDetailsProps['values'], value: string) => void;
  onContinue: () => void;
}

export interface AddOccupantLeaseProps {
  step: 1 | 2 | 3;
  values: {
    leaseLength: 6 | 12 | 'custom';
    rentCentavos: string;
    depositCentavos: string;
    dueDay: number;
    consentAccepted: boolean;
    photoSlots: [string?, string?, string?];
  };
  onChange: <K extends keyof AddOccupantLeaseProps['values']>(
    field: K,
    value: AddOccupantLeaseProps['values'][K]
  ) => void;
  onSave: () => void;
}

export interface AddOccupantSuccessProps {
  roomLabel: string;
  moveInDate: string;
  rentCentavos: Centavos;
  firstPaymentDue: string;
  depositStatus: 'recorded' | 'pending';
  onRecordDeposit: () => void;
  onSendSummary: () => void;
  onBackToRooms: () => void;
}

export interface MeterReadingViewProps {
  roomLabel: string;
  occupantName: string;
  meters: {
    type: MeterType;
    previousValue: number;
    currentValueInput: string;
    rateLabel: string;
    computedChargeLabel: string;
    meterReset: boolean;
  }[];
  summary: {
    rentCentavos: Centavos;
    electricityCentavos: Centavos;
    waterCentavos: Centavos;
    totalCentavos: Centavos;
  };
  onReadingChange: (type: MeterType, value: string) => void;
  onToggleReset: (type: MeterType) => void;
  onSave: () => void;
}

export interface ReceiptViewProps {
  tenantName: string;
  status: 'success';
  paidAt: string;
  lines: { label: string; amountCentavos: Centavos }[];
  totalCentavos: Centavos;
  onShareMessenger: () => void;
  onShareSms: () => void;
  onSaveImage: () => void;
}
