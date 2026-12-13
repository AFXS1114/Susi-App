/**
 * P0 unit tests: bill computation (spec Section 5) and status logic.
 * These lock in the integer-centavo math that the Security Rules also verify.
 */
import {
  computeBill,
  roomStatus,
  balanceOf,
  daysLate,
  formatPeso,
  DUE_SOON_WINDOW_DAYS,
} from '../src/contracts/entities';

describe('computeBill (spec Section 5 example must pass)', () => {
  test('spec example: electric 1240->1312 @1250, water 85->92 @3000, rent 350000', () => {
    const result = computeBill({
      rentCentavos: 350000,
      electricity: { previousValue: 1240, currentValue: 1312, rateCentavosPerUnit: 1250 },
      water: { previousValue: 85, currentValue: 92, rateCentavosPerUnit: 3000 },
    });
    expect(result.electricityCentavos).toBe(90000); // 72 units x 1250
    expect(result.waterCentavos).toBe(21000); // 7 units x 3000
    expect(result.totalCentavos).toBe(461000); // P4,610
    expect(formatPeso(result.totalCentavos)).toBe('₱4,610');
  });

  test('meter reset: consumption is currentValue only', () => {
    const result = computeBill({
      rentCentavos: 100000,
      electricity: {
        previousValue: 1312,
        currentValue: 55,
        rateCentavosPerUnit: 1250,
        meterReset: true,
      },
    });
    expect(result.electricityCentavos).toBe(55 * 1250);
  });

  test('backwards reading without reset flag throws', () => {
    expect(() =>
      computeBill({
        rentCentavos: 0,
        electricity: { previousValue: 1312, currentValue: 1200, rateCentavosPerUnit: 1250 },
      })
    ).toThrow('went backwards');
  });

  test('missing meters means zero utility charges', () => {
    const result = computeBill({ rentCentavos: 350000 });
    expect(result.totalCentavos).toBe(350000);
  });
});

describe('roomStatus (spec Section 5 table)', () => {
  const today = '2026-06-10';

  test('balance 0 => paid', () => {
    expect(
      roomStatus({ balanceCentavos: 0, dueDate: '2026-06-05', today, hasActiveOccupant: true })
    ).toBe('paid');
  });

  test('within 5 days of due => dueSoon', () => {
    expect(
      roomStatus({ balanceCentavos: 100, dueDate: '2026-06-13', today, hasActiveOccupant: true })
    ).toBe('dueSoon');
  });

  test('past due => overdue', () => {
    expect(
      roomStatus({ balanceCentavos: 100, dueDate: '2026-06-01', today, hasActiveOccupant: true })
    ).toBe('overdue');
  });

  test('due date more than 5 days away => upcoming', () => {
    expect(
      roomStatus({ balanceCentavos: 100, dueDate: '2026-06-20', today, hasActiveOccupant: true })
    ).toBe('upcoming');
  });

  test('no occupant => vacant regardless of balance', () => {
    expect(
      roomStatus({ balanceCentavos: 100, dueDate: '2026-06-01', today, hasActiveOccupant: false })
    ).toBe('vacant');
  });

  test('window constant is 5 days', () => {
    expect(DUE_SOON_WINDOW_DAYS).toBe(5);
  });
});

describe('balanceOf / daysLate', () => {
  test('balance is total minus paid', () => {
    expect(balanceOf({ totalCentavos: 461000, paidCentavos: 100000 })).toBe(361000);
  });

  test('daysLate counts full days past due', () => {
    expect(daysLate('2026-06-01', '2026-06-13')).toBe(12);
  });

  test('daysLate is 0 when not yet due', () => {
    expect(daysLate('2026-06-20', '2026-06-13')).toBe(0);
  });
});

describe('formatPeso', () => {
  test('whole pesos', () => {
    expect(formatPeso(461000)).toBe('₱4,610');
  });

  test('centavo remainder', () => {
    expect(formatPeso(123456)).toBe('₱1,234.56');
  });

  test('zero', () => {
    expect(formatPeso(0)).toBe('₱0');
  });

  test('350000 => ₱3,500', () => {
    expect(formatPeso(350000)).toBe('₱3,500');
  });

  test('125000 => ₱1,250', () => {
    expect(formatPeso(125000)).toBe('₱1,250');
  });

  test('350050 => ₱3,500.50', () => {
    expect(formatPeso(350050)).toBe('₱3,500.50');
  });
});
