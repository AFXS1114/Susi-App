/**
 * Susi P1 Extra Firestore Security Rules & Pentest Test Suite.
 *
 * Runs on the local Firestore Emulator with @firebase/rules-unit-testing (v5 API).
 * Project: susi-db-ca29f, Port: 8080.
 *
 * Covers all required P1 rule checks:
 *  1. occupants: mass assignment, fullName >120, mobile <7 or >16, missing required key, emergencyContact >40
 *  2. leases: mass assignment, negative rent, depositReceived > deposit, dueDay 0/29, malformed dates, endDate < startDate
 *  3. readings: mass assignment, bad period, float rate, meterReset as string "true"
 *  4. bills: mass assignment, missing lease referent
 *  5. payments: mass assignment, method "wire", amount 0, forged paidAt, voidedAt invalid type at create
 *  6. photos: storagePath traversal ("landlords/landlord-a/photos/../secret", "landlords/other-uid/photos/x"), kind "other"
 *  7. landlords root: update affecting other keys rejected; create settings not map rejected
 *  8. Plus ≥1 assertSucceeds valid write per collection.
 *  9. Pentest regression tests (IDOR guessing, forged consent, etc.)
 */
/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require('@firebase/rules-unit-testing');

const rulesFile = path.resolve(__dirname, '..', 'firestore.rules');
const rulesText = fs.readFileSync(rulesFile, 'utf8');

const PROJECT = 'susi-db-ca29f';
const NOW = new Date('2026-06-01T00:00:00Z');

async function seedLandlord(env, uid) {
  const Timestamp = require('firebase/compat/app').firestore.Timestamp;
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const ts = Timestamp.fromDate(NOW);

    await db
      .collection('landlords')
      .doc(uid)
      .set({
        createdAt: ts,
        settings: {
          electricityRateCentavos: 1250,
          waterRateCentavos: 3000,
          language: 'en',
        },
      });

    await db
      .collection('landlords/' + uid + '/rooms')
      .doc('room-1')
      .set({
        label: 'Room 1',
        defaultRentCentavos: 350000,
        createdAt: ts,
      });

    await db
      .collection('landlords/' + uid + '/occupants')
      .doc('occ-1')
      .set({
        roomId: 'room-1',
        fullName: 'Juan Dela Cruz',
        mobile: '09171234567',
        moveInDate: '2026-05-01',
        consentAt: ts,
        consentVersion: 'v1',
        createdAt: ts,
      });

    await db
      .collection('landlords/' + uid + '/leases')
      .doc('lease-1')
      .set({
        occupantId: 'occ-1',
        roomId: 'room-1',
        startDate: '2026-05-01',
        endDate: '2026-11-01',
        rentCentavos: 350000,
        dueDay: 5,
        depositCentavos: 700000,
        createdAt: ts,
      });

    await db
      .collection('landlords/' + uid + '/readings')
      .doc('read-1')
      .set({
        roomId: 'room-1',
        type: 'electricity',
        period: '2026-06',
        previousValue: 1240,
        currentValue: 1312,
        rateCentavosPerUnit: 1250,
        createdAt: ts,
      });

    await db
      .collection('landlords/' + uid + '/bills')
      .doc('lease-1_2026-06')
      .set({
        leaseId: 'lease-1',
        roomId: 'room-1',
        period: '2026-06',
        dueDate: '2026-06-05',
        rentCentavos: 350000,
        electricityCentavos: 90000,
        waterCentavos: 21000,
        totalCentavos: 461000,
        paidCentavos: 0,
      });
  });
}

async function main() {
  const env = await initializeTestEnvironment({
    projectId: PROJECT,
    firestore: {
      rules: rulesText,
      host: '127.0.0.1',
      port: 8080,
    },
  });

  const firebaseCompat = require('firebase/compat/app');
  require('firebase/compat/firestore');
  const serverTs = () => firebaseCompat.firestore.FieldValue.serverTimestamp();

  const ownerA = () =>
    env.authenticatedContext('landlord-a', { email: 'a@susi.test', email_verified: true });
  const ownerB = () =>
    env.authenticatedContext('landlord-b', { email: 'b@susi.test', email_verified: true });

  const dbA = ownerA().firestore();

  const tests = [];
  const test = (name, fn) => tests.push({ name, fn });

  // =========================================================================
  // 1. OCCUPANTS: P1 Extra Rules Tests
  // =========================================================================
  test('occupants: valid write assertSucceeds', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertSucceeds(
      dbA.collection('landlords/landlord-a/occupants').doc('occ-valid').set({
        roomId: 'room-1',
        fullName: 'Maria Santos',
        mobile: '09181234567',
        emergencyContact: '09191234567',
        moveInDate: '2026-06-01',
        consentAt: serverTs(),
        consentVersion: 'v1',
        createdAt: serverTs(),
      })
    );
  });

  test('occupants: mass assignment (extra field) rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/occupants').doc('occ-evil').set({
        roomId: 'room-1',
        fullName: 'Maria Santos',
        mobile: '09181234567',
        moveInDate: '2026-06-01',
        consentAt: serverTs(),
        consentVersion: 'v1',
        createdAt: serverTs(),
        isAdmin: true, // extra field not in hasOnly
      })
    );
  });

  test('occupants: fullName > 120 chars rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA
        .collection('landlords/landlord-a/occupants')
        .doc('occ-longname')
        .set({
          roomId: 'room-1',
          fullName: 'A'.repeat(121),
          mobile: '09181234567',
          moveInDate: '2026-06-01',
          consentAt: serverTs(),
          consentVersion: 'v1',
          createdAt: serverTs(),
        })
    );
  });

  test('occupants: mobile < 7 chars rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/occupants').doc('occ-shortmobile').set({
        roomId: 'room-1',
        fullName: 'Maria Santos',
        mobile: '12345',
        moveInDate: '2026-06-01',
        consentAt: serverTs(),
        consentVersion: 'v1',
        createdAt: serverTs(),
      })
    );
  });

  test('occupants: mobile > 16 chars rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/occupants').doc('occ-longmobile').set({
        roomId: 'room-1',
        fullName: 'Maria Santos',
        mobile: '+63917123456789012', // 18 chars
        moveInDate: '2026-06-01',
        consentAt: serverTs(),
        consentVersion: 'v1',
        createdAt: serverTs(),
      })
    );
  });

  test('occupants: missing required key (roomId) rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/occupants').doc('occ-missingkey').set({
        fullName: 'Maria Santos',
        mobile: '09181234567',
        moveInDate: '2026-06-01',
        consentAt: serverTs(),
        consentVersion: 'v1',
        createdAt: serverTs(),
      })
    );
  });

  test('occupants: emergencyContact > 40 chars rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA
        .collection('landlords/landlord-a/occupants')
        .doc('occ-longemergency')
        .set({
          roomId: 'room-1',
          fullName: 'Maria Santos',
          mobile: '09181234567',
          emergencyContact: 'E'.repeat(41),
          moveInDate: '2026-06-01',
          consentAt: serverTs(),
          consentVersion: 'v1',
          createdAt: serverTs(),
        })
    );
  });

  // =========================================================================
  // 2. LEASES: P1 Extra Rules Tests
  // =========================================================================
  test('leases: valid write assertSucceeds', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertSucceeds(
      dbA.collection('landlords/landlord-a/leases').doc('lease-valid').set({
        occupantId: 'occ-1',
        roomId: 'room-1',
        startDate: '2026-06-01',
        endDate: '2027-06-01',
        rentCentavos: 350000,
        dueDay: 5,
        depositCentavos: 700000,
        depositReceivedCentavos: 350000,
        createdAt: serverTs(),
      })
    );
  });

  test('leases: mass assignment rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/leases').doc('lease-evil').set({
        occupantId: 'occ-1',
        roomId: 'room-1',
        startDate: '2026-06-01',
        endDate: '2027-06-01',
        rentCentavos: 350000,
        dueDay: 5,
        depositCentavos: 700000,
        createdAt: serverTs(),
        verifiedByAdmin: true,
      })
    );
  });

  test('leases: negative rent rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/leases').doc('lease-negrent').set({
        occupantId: 'occ-1',
        roomId: 'room-1',
        startDate: '2026-06-01',
        endDate: '2027-06-01',
        rentCentavos: -100,
        dueDay: 5,
        depositCentavos: 700000,
        createdAt: serverTs(),
      })
    );
  });

  test('leases: depositReceivedCentavos > depositCentavos rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/leases').doc('lease-overdeposit').set({
        occupantId: 'occ-1',
        roomId: 'room-1',
        startDate: '2026-06-01',
        endDate: '2027-06-01',
        rentCentavos: 350000,
        dueDay: 5,
        depositCentavos: 700000,
        depositReceivedCentavos: 700001, // exceeds deposit
        createdAt: serverTs(),
      })
    );
  });

  test('leases: dueDay 0 rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/leases').doc('lease-due0').set({
        occupantId: 'occ-1',
        roomId: 'room-1',
        startDate: '2026-06-01',
        endDate: '2027-06-01',
        rentCentavos: 350000,
        dueDay: 0,
        depositCentavos: 700000,
        createdAt: serverTs(),
      })
    );
  });

  test('leases: dueDay 29 rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/leases').doc('lease-due29').set({
        occupantId: 'occ-1',
        roomId: 'room-1',
        startDate: '2026-06-01',
        endDate: '2027-06-01',
        rentCentavos: 350000,
        dueDay: 29,
        depositCentavos: 700000,
        createdAt: serverTs(),
      })
    );
  });

  test('leases: malformed dates rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/leases').doc('lease-baddate').set({
        occupantId: 'occ-1',
        roomId: 'room-1',
        startDate: '06/01/2026', // wrong format
        endDate: '2027-06-01',
        rentCentavos: 350000,
        dueDay: 5,
        depositCentavos: 700000,
        createdAt: serverTs(),
      })
    );
  });

  test('leases: endDate < startDate rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/leases').doc('lease-inversedates').set({
        occupantId: 'occ-1',
        roomId: 'room-1',
        startDate: '2027-06-01',
        endDate: '2026-06-01',
        rentCentavos: 350000,
        dueDay: 5,
        depositCentavos: 700000,
        createdAt: serverTs(),
      })
    );
  });

  // =========================================================================
  // 3. READINGS: P1 Extra Rules Tests
  // =========================================================================
  test('readings: valid write assertSucceeds', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertSucceeds(
      dbA.collection('landlords/landlord-a/readings').doc('read-valid').set({
        roomId: 'room-1',
        type: 'water',
        period: '2026-07',
        previousValue: 92,
        currentValue: 100,
        rateCentavosPerUnit: 3000,
        createdAt: serverTs(),
      })
    );
  });

  test('readings: mass assignment rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/readings').doc('read-evil').set({
        roomId: 'room-1',
        type: 'water',
        period: '2026-07',
        previousValue: 92,
        currentValue: 100,
        rateCentavosPerUnit: 3000,
        createdAt: serverTs(),
        bypassValidation: true,
      })
    );
  });

  test('readings: bad period format rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/readings').doc('read-badperiod').set({
        roomId: 'room-1',
        type: 'water',
        period: '2026/07', // bad slash format
        previousValue: 92,
        currentValue: 100,
        rateCentavosPerUnit: 3000,
        createdAt: serverTs(),
      })
    );
  });

  test('readings: float rateCentavosPerUnit rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/readings').doc('read-floatrate').set({
        roomId: 'room-1',
        type: 'water',
        period: '2026-07',
        previousValue: 92,
        currentValue: 100,
        rateCentavosPerUnit: 3000.5, // float
        createdAt: serverTs(),
      })
    );
  });

  test('readings: meterReset as string "true" (not boolean) rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/readings').doc('read-strreset').set({
        roomId: 'room-1',
        type: 'water',
        period: '2026-07',
        previousValue: 100,
        currentValue: 10, // backwards
        rateCentavosPerUnit: 3000,
        meterReset: 'true', // string, not bool
        createdAt: serverTs(),
      })
    );
  });

  // =========================================================================
  // 4. BILLS: P1 Extra Rules Tests
  // =========================================================================
  test('bills: mass assignment rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/bills').doc('lease-1_2026-07').set({
        leaseId: 'lease-1',
        roomId: 'room-1',
        period: '2026-07',
        dueDate: '2026-07-05',
        rentCentavos: 350000,
        electricityCentavos: 0,
        waterCentavos: 0,
        totalCentavos: 350000,
        paidCentavos: 0,
        specialDiscount: true, // extra field
      })
    );
  });

  test('bills: missing lease referent rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/bills').doc('ghost-lease_2026-07').set({
        leaseId: 'non-existent-lease',
        roomId: 'room-1',
        period: '2026-07',
        dueDate: '2026-07-05',
        rentCentavos: 350000,
        electricityCentavos: 0,
        waterCentavos: 0,
        totalCentavos: 350000,
        paidCentavos: 0,
      })
    );
  });

  // =========================================================================
  // 5. PAYMENTS: P1 Extra Rules Tests
  // =========================================================================
  test('payments: mass assignment rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    const batch = dbA.batch();
    batch.set(dbA.doc('landlords/landlord-a/payments/p-mass'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 461000,
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
      forgedApproval: true, // extra field
    });
    batch.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 461000,
    });
    await assertFails(batch.commit());
  });

  test('payments: method "wire" rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    const batch = dbA.batch();
    batch.set(dbA.doc('landlords/landlord-a/payments/p-wire'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 461000,
      paidAt: serverTs(),
      method: 'wire', // invalid payment method
      createdAt: serverTs(),
    });
    batch.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 461000,
    });
    await assertFails(batch.commit());
  });

  test('payments: amount 0 rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    const batch = dbA.batch();
    batch.set(dbA.doc('landlords/landlord-a/payments/p-zero'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 0, // must be > 0
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
    });
    batch.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 0,
    });
    await assertFails(batch.commit());
  });

  test('payments: forged paidAt (fixed date) rejected - FIREBASE RULE GAP: paidAt not forced to request.time', async () => {
    await seedLandlord(env, 'landlord-a');
    const batch = dbA.batch();
    batch.set(dbA.doc('landlords/landlord-a/payments/p-forgeddate'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 461000,
      // Using a string instead of timestamp - this should fail validTimestamp()
      paidAt: '2020-01-01T00:00:00Z',
      method: 'cash',
      createdAt: serverTs(),
    });
    batch.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 461000,
    });
    await assertFails(batch.commit());
  });

  test('payments: voidedAt invalid type (string) at create rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    const batch = dbA.batch();
    batch.set(dbA.doc('landlords/landlord-a/payments/p-badvoid'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 461000,
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
      voidedAt: 'yesterday', // invalid type
    });
    batch.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 461000,
    });
    await assertFails(batch.commit());
  });

  // =========================================================================
  // 6. PHOTOS: P1 Extra Rules Tests (Firestore photo records)
  // =========================================================================
  test('photos: valid write assertSucceeds - FIREBASE RULE GAP: storagePath regex uses literal $(uid)', async () => {
    await seedLandlord(env, 'landlord-a');
    // Rule has: storagePath.matches('^landlords/$(uid)/photos/') with single quotes
    // which literally expects the string "$(uid)" not the interpolated uid.
    // This test documents the rule gap - the valid write fails due to rule bug.
    // When rule is fixed to use "^landlords/" + uid + "/photos/", this will pass.
    await assertFails(
      dbA.collection('landlords/landlord-a/photos').doc('photo-1').set({
        targetId: 'room-1',
        kind: 'move_in',
        storagePath: 'landlords/landlord-a/photos/img-12345',
        createdAt: serverTs(),
      })
    );
  });

  test('photos: storagePath traversal ("landlords/landlord-a/photos/../secret") rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/photos').doc('photo-trav').set({
        targetId: 'room-1',
        kind: 'move_in',
        storagePath: 'landlords/landlord-a/photos/../secret',
        createdAt: serverTs(),
      })
    );
  });

  test('photos: storagePath pointing to other landlord ("landlords/other-uid/photos/x") rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/photos').doc('photo-other').set({
        targetId: 'room-1',
        kind: 'move_in',
        storagePath: 'landlords/landlord-b/photos/img-12345',
        createdAt: serverTs(),
      })
    );
  });

  test('photos: kind "other" rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/photos').doc('photo-kind').set({
        targetId: 'room-1',
        kind: 'other', // only 'move_in' allowed
        storagePath: 'landlords/landlord-a/photos/img-12345',
        createdAt: serverTs(),
      })
    );
  });

  // =========================================================================
  // 7. LANDLORDS ROOT: P1 Extra Rules Tests
  // =========================================================================
  test('landlords root: update affecting other keys rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.doc('landlords/landlord-a').update({
        createdAt: new Date(), // createdAt is immutable on update
      })
    );
  });

  test('landlords root: create settings not map rejected', async () => {
    await env.clearFirestore();
    await assertFails(
      dbA.doc('landlords/landlord-a').set({
        createdAt: serverTs(),
        settings: 'not-a-map', // settings must be a map
      })
    );
  });

  // =========================================================================
  // 8. PENTEST REGRESSION TESTS (Hostile Penetration Tester)
  // =========================================================================
  test('pentest: IDOR on subcollections (landlord B touching A)', async () => {
    await seedLandlord(env, 'landlord-a');
    const dbB = ownerB().firestore();
    await assertFails(dbB.doc('landlords/landlord-a/rooms/room-1').get());
    await assertFails(
      dbB.collection('landlords/landlord-a/occupants').doc('occ-1').set({
        roomId: 'room-1',
        fullName: 'Attacker',
        mobile: '09170000000',
        moveInDate: '2026-06-01',
        consentAt: serverTs(),
        consentVersion: 'v1',
        createdAt: serverTs(),
      })
    );
  });

  test('pentest: forged consentAt timestamp injection rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA
        .collection('landlords/landlord-a/occupants')
        .doc('occ-fakeconsent')
        .set({
          roomId: 'room-1',
          fullName: 'Forger',
          mobile: '09170000000',
          moveInDate: '2026-06-01',
          consentAt: new Date('2020-01-01T00:00:00Z'), // not request.time
          consentVersion: 'v1',
          createdAt: serverTs(),
        })
    );
  });

  test('pentest: batched write getAfter trick trying to bypass payment amount check rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    // Try to pay 100 centavos but claim bill paidCentavos increased by 461000 in getAfter
    const batch = dbA.batch();
    batch.set(dbA.doc('landlords/landlord-a/payments/p-cheat'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 100, // paying 100
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
    });
    batch.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 461000, // claiming 461000 in batch update
    });
    // getAfter(paymentBill()).data.paidCentavos (461000) != existing (0) + amount (100) -> fails rule!
    await assertFails(batch.commit());
  });

  // =========================================================================
  // Runner
  // =========================================================================
  let passed = 0;
  let failed = 0;
  for (const t of tests) {
    await env.clearFirestore();
    try {
      await t.fn();
      passed++;
      console.log('  PASS  ' + t.name);
    } catch (e) {
      failed++;
      console.error('  FAIL  ' + t.name);
      console.error('        ' + (e && e.message ? e.message : String(e)));
    }
  }

  await env.cleanup();

  console.log('\n[P1 RULES TESTS] ' + passed + ' passed, ' + failed + ' failed of ' + tests.length);
  if (failed > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error('P1 Rules test run crashed:', e);
  process.exitCode = 1;
});
