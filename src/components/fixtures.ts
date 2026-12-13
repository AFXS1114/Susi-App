// Fixtures for Susi UI components
import {
  HomeViewProps,
  RoomsViewProps,
  RoomDetailViewProps,
  AddOccupantDetailsProps,
  AddOccupantLeaseProps,
  AddOccupantSuccessProps,
  ReceiptViewProps,
  MeterReadingViewProps,
} from '../contracts/entities';

// HomeView fixtures
export const homeViewLoading: HomeViewProps = {
  status: 'loading',
  monthLabel: 'Loading...',
  overdue: { totalCentavos: 0, tenantCount: 0 },
  collected: { totalCentavos: 0 },
  pending: { totalCentavos: 0 },
  needsAction: [],
  occupancy: { filled: 0, total: 0 },
  onSendReminder: () => {},
  onMarkPaid: () => {},
};

export const homeViewEmpty: HomeViewProps = {
  status: 'empty',
  monthLabel: 'January 2024',
  overdue: { totalCentavos: 0, tenantCount: 0 },
  collected: { totalCentavos: 0 },
  pending: { totalCentavos: 0 },
  needsAction: [],
  occupancy: { filled: 0, total: 0 },
  onSendReminder: () => {},
  onMarkPaid: () => {},
};

export const homeViewSuccess: HomeViewProps = {
  status: 'ready',
  monthLabel: 'January 2024',
  overdue: { totalCentavos: 461000, tenantCount: 2 }, // ₱4,610
  collected: { totalCentavos: 120000 }, // ₱1,200
  pending: { totalCentavos: 341000 }, // ₱3,410
  needsAction: [
    {
      roomLabel: 'Room 1',
      occupantName: 'Juan Dela Rosa',
      daysLate: 12,
      amountCentavos: 461000,
    },
    {
      roomLabel: 'Room 3',
      occupantName: 'Maria Santos',
      daysLate: 5,
      amountCentavos: 85000,
    },
  ],
  occupancy: { filled: 8, total: 10 },
  onSendReminder: (item) => {},
  onMarkPaid: (item) => {},
};

export const homeViewError: HomeViewProps = {
  status: 'error',
  monthLabel: 'January 2024',
  overdue: { totalCentavos: 0, tenantCount: 0 },
  collected: { totalCentavos: 0 },
  pending: { totalCentavos: 0 },
  needsAction: [],
  occupancy: { filled: 0, total: 0 },
  onSendReminder: () => {},
  onMarkPaid: () => {},
};

// RoomsView fixtures
export const roomsViewLoading: RoomsViewProps = {
  status: 'loading',
  filter: 'all',
  rooms: [],
  onFilterChange: () => {},
  onRoomPress: () => {},
  onAddRoom: () => {},
};

export const roomsViewEmpty: RoomsViewProps = {
  status: 'empty',
  filter: 'all',
  rooms: [],
  onFilterChange: () => {},
  onRoomPress: () => {},
  onAddRoom: () => {},
};

export const roomsViewSuccess: RoomsViewProps = {
  status: 'ready',
  filter: 'all',
  rooms: [
    {
      id: '1',
      label: 'Room 1',
      status: 'overdue',
      occupantName: 'Juan Dela Rosa',
      dueDate: '2024-01-15',
    },
    { id: '2', label: 'Room 2', status: 'dueSoon', occupantName: 'Ana Lim', dueDate: '2024-01-20' },
    {
      id: '3',
      label: 'Room 3',
      status: 'paid',
      occupantName: 'Carlos Garcia',
      dueDate: '2024-01-10',
    },
    { id: '4', label: 'Room 4', status: 'vacant', dueDate: undefined },
    {
      id: '5',
      label: 'Room 5',
      status: 'upcoming',
      occupantName: 'Luis Reyes',
      dueDate: '2024-02-01',
    },
  ],
  onFilterChange: () => {},
  onRoomPress: () => {},
  onAddRoom: () => {},
};

// RoomDetailView fixtures
export const roomDetailViewLoading: RoomDetailViewProps = {
  status: 'loading',
  room: { id: '1', label: 'Room 1', status: 'overdue' },
  occupant: undefined,
  paymentHistory: [],
  onSendReminder: () => {},
  onMarkPaid: () => {},
  onMoveInPhotos: () => {},
  onMeterReadings: () => {},
};

export const roomDetailViewSuccess: RoomDetailViewProps = {
  status: 'ready',
  room: { id: '1', label: 'Room 1', status: 'overdue' },
  occupant: {
    fullName: 'Juan Dela Rosa',
    mobile: '09123456789',
    rentCentavos: 350000,
    dueDay: 15,
    leaseDates: 'Jan 2023 - Jan 2024',
    depositHeld: 100000,
  },
  paymentHistory: [
    { period: '2023-12', dateLabel: 'Jan 10, 2024', amountCentavos: 350000, status: 'paid' },
    { period: '2023-11', dateLabel: 'Dec 10, 2023', amountCentavos: 350000, status: 'paid' },
    { period: '2023-10', dateLabel: 'Nov 10, 2023', amountCentavos: 350000, status: 'paid' },
    { period: '2023-09', dateLabel: 'Oct 10, 2023', amountCentavos: 350000, status: 'paid' },
    { period: '2023-08', dateLabel: 'Sep 10, 2023', amountCentavos: 350000, status: 'overdue' },
  ],
  onSendReminder: () => {},
  onMarkPaid: () => {},
  onMoveInPhotos: () => {},
  onMeterReadings: () => {},
};

// AddOccupant fixtures
export const addOccupantDetailsLoading: AddOccupantDetailsProps = {
  step: 1,
  values: { fullName: '', mobile: '', emergencyContact: '', roomLabel: '', moveInDate: '' },
  onChange: () => {},
  onContinue: () => {},
};

export const addOccupantDetailsSuccess: AddOccupantDetailsProps = {
  step: 1,
  values: {
    fullName: 'Juan Dela Rosa',
    mobile: '09123456789',
    emergencyContact: '09876543210',
    roomLabel: 'Room 1',
    moveInDate: '2024-01-15',
  },
  onChange: () => {},
  onContinue: () => {},
};

export const addOccupantLeaseLoading: AddOccupantLeaseProps = {
  step: 2,
  values: {
    leaseLength: 6,
    rentCentavos: '',
    depositCentavos: '',
    dueDay: 15,
    consentAccepted: false,
    photoSlots: [undefined, undefined, undefined],
  },
  onChange: () => {},
  onSave: () => {},
};

export const addOccupantLeaseSuccess: AddOccupantLeaseProps = {
  step: 2,
  values: {
    leaseLength: 6,
    rentCentavos: '350000',
    depositCentavos: '100000',
    dueDay: 15,
    consentAccepted: true,
    photoSlots: [undefined, undefined, undefined],
  },
  onChange: () => {},
  onSave: () => {},
};

export const addOccupantSuccessProps: AddOccupantSuccessProps = {
  roomLabel: 'Room 1',
  moveInDate: '2024-01-15',
  rentCentavos: 350000,
  firstPaymentDue: '2024-02-15',
  depositStatus: 'pending',
  onRecordDeposit: () => {},
  onSendSummary: () => {},
  onBackToRooms: () => {},
};

// MeterReadingView fixtures
export const meterReadingViewLoading: MeterReadingViewProps = {
  roomLabel: 'Room 1',
  occupantName: 'Juan Dela Rosa',
  meters: [],
  summary: { rentCentavos: 0, electricityCentavos: 0, waterCentavos: 0, totalCentavos: 0 },
  onReadingChange: () => {},
  onToggleReset: () => {},
  onSave: () => {},
};

export const meterReadingViewSuccess: MeterReadingViewProps = {
  roomLabel: 'Room 1',
  occupantName: 'Juan Dela Rosa',
  meters: [
    {
      type: 'electricity',
      previousValue: 1240,
      currentValueInput: '1312',
      rateLabel: '₱12.50/unit',
      computedChargeLabel: '₱900',
      meterReset: false,
    },
    {
      type: 'water',
      previousValue: 85,
      currentValueInput: '92',
      rateLabel: '₱3,000/unit',
      computedChargeLabel: '₱210',
      meterReset: false,
    },
  ],
  summary: {
    rentCentavos: 350000,
    electricityCentavos: 90000,
    waterCentavos: 21000,
    totalCentavos: 461000,
  },
  onReadingChange: () => {},
  onToggleReset: () => {},
  onSave: () => {},
};

// ReceiptView fixtures
export const receiptViewSuccess: ReceiptViewProps = {
  tenantName: 'Juan Dela Rosa',
  status: 'success',
  paidAt: '2024-01-15T10:30:00Z',
  lines: [
    { label: 'Rent (Jan)', amountCentavos: 350000 },
    { label: 'Electricity', amountCentavos: 90000 },
    { label: 'Water', amountCentavos: 21000 },
  ],
  totalCentavos: 461000,
  onShareMessenger: () => {},
  onShareSms: () => {},
  onSaveImage: () => {},
};

// Additional component fixtures
export const offlineIndicatorFixture = {
  online: false,
  pendingWrites: 3,
  onRetry: () => {},
};

export const rejectedWriteFixture = {
  error: {
    code: 'rejected_write',
    message: 'Payment could not be saved. The amount exceeds the outstanding balance.',
    retryable: false,
  } as const,
  onRetry: () => {},
  onReview: () => {},
};

export const destructiveConfirmFixture = {
  title: 'Delete room',
  message: 'Are you sure you want to archive Room 1? This cannot be undone.',
  confirmLabel: 'Archive',
  cancelLabel: 'Cancel',
  onConfirm: () => {},
  onCancel: () => {},
};
