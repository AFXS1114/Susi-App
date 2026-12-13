/**
 * Susi Firestore Security Rules test suite (v5 API: @firebase/rules-unit-testing).
 *
 * Run with:  npm run emulators:up
 * which boots the Auth + Firestore emulators for project susi-db-ca29f and
 * executes this file against them (spec P0: rules tests run on the local
 * Emulator Suite, never the production project).
 *
 * Coverage required by spec Section 10, per collection:
 *  - owner can perform each allowed operation with valid data
 *  - unauthenticated can do nothing
 *  - landlord B cannot touch landlord A's documents (IDOR, guessed ids)
 *  - extra fields rejected (mass assignment)
 *  - wrong types, floats, negative amounts, oversized strings, bad enums
 *  - forged timestamps rejected
 *  - forged totals / paidCentavos rejected, overpayment rejected
 *  - payment replay fails, void-twice fails, payment delete fails
 *  - deletes rejected unless deletion flag set
 *  - no recursive wildcard allow rule exists
 *
 * Notes:
 *  - `createdAt`/`consentAt` invariants compare against request.time, so
 *    rule-enforced writes use FieldValue.serverTimestamp() (the emulator
 *    fills it with request.time); seeded docs use withSecurityRulesDisabled.
 *  - Money is integer centavos; floats are a different Firestore type and
 *    must fail `is int` checks.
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

// Fixed seed timestamps (used only inside withSecurityRulesDisabled).
const NOW = new Date('2026-06-01T00:00:00Z');

// ---------------------------------------------------------------------------
// Seed helper - writes fixture data with rules DISABLED so that
// createdAt/consentAt fixed timestamps are accepted.
// ---------------------------------------------------------------------------
async function seedLandlord(env, uid) {
  // Compat statics live on the app namespace's firestore property.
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

    const room = await db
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

    const lease = await db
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
      .collection('landlords/' + uid + '/readings')
      .doc('read-2')
      .set({
        roomId: 'room-1',
        type: 'water',
        period: '2026-06',
        previousValue: 85,
        currentValue: 92,
        rateCentavosPerUnit: 3000,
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

    return { room, lease };
  });
}

// ---------------------------------------------------------------------------
// Test harness
// ---------------------------------------------------------------------------
async function main() {
  const env = await initializeTestEnvironment({
    projectId: PROJECT,
    firestore: {
      rules: rulesText,
      host: '127.0.0.1',
      port: 8080,
    },
  });

  // serverTimestamp() so rule-enforced `== request.time` invariants pass.
  // The compat subpath registers its API onto the shared app namespace.
  const firebaseCompat = require('firebase/compat/app');
  require('firebase/compat/firestore');
  const serverTs = () => firebaseCompat.firestore.FieldValue.serverTimestamp();

  // Per-test contexts (rules enforced).
  const ownerA = () =>
    env.authenticatedContext('landlord-a', { email: 'a@susi.test', email_verified: true });
  const ownerB = () =>
    env.authenticatedContext('landlord-b', { email: 'b@susi.test', email_verified: true });
  const unverified = () =>
    env.authenticatedContext('unverified-a', { email: 'u@susi.test', email_verified: false });
  const unauth = () => env.unauthenticatedContext();

  const dbA = ownerA().firestore();
  const dbB = ownerB().firestore();

  const tests = [];
  const test = (name, fn) => tests.push({ name, fn });

  // =========================================================================
  // UNAUTHENTICATED
  // =========================================================================
  test('unauth: cannot read any collection', async () => {
    const db = unauth().firestore();
    await assertFails(db.doc('landlords/landlord-a').get());
    await assertFails(db.collection('landlords/landlord-a/rooms').get());
    await assertFails(db.collection('landlords/landlord-a/payments').get());
    await assertFails(db.collection('landlords/landlord-a/photos').get());
  });

  test('unauth: cannot write any collection', async () => {
    const db = unauth().firestore();
    await assertFails(db.doc('landlords/landlord-x').set({ createdAt: NOW, settings: {} }));
    await assertFails(
      db.collection('landlords/landlord-a/rooms').add({ label: 'X', createdAt: NOW })
    );
  });

  // =========================================================================
  // EMAIL VERIFICATION
  // =========================================================================
  test('unverified email: cannot access data', async () => {
    const db = unverified().firestore();
    await assertFails(db.doc('landlords/unverified-a').get());
    await assertFails(db.doc('landlords/unverified-a').set({ createdAt: NOW, settings: {} }));
  });

  // =========================================================================
  // OWNER: valid writes with serverTimestamp
  // =========================================================================
  test('owner: create root landlord doc with valid settings', async () => {
    await assertSucceeds(
      dbA.doc('landlords/landlord-a').set({
        createdAt: serverTs(),
        settings: {
          electricityRateCentavos: 1250,
          waterRateCentavos: 3000,
          language: 'en',
        },
      })
    );
  });

  test('owner: create room with valid data', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertSucceeds(
      dbA.collection('landlords/landlord-a/rooms').doc('room-2').set({
        label: 'Room 2',
        propertyLabel: 'Makati',
        defaultRentCentavos: 400000,
        createdAt: serverTs(),
      })
    );
  });

  test('owner: extra room fields rejected (mass assignment)', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/rooms').doc('room-evil').set({
        label: 'Room 2',
        owner: 'landlord-a', // extra field must be rejected
        createdAt: serverTs(),
      })
    );
  });

  test('owner: oversized room label rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA
        .collection('landlords/landlord-a/rooms')
        .doc('room-long')
        .set({
          label: 'x'.repeat(65),
          createdAt: serverTs(),
        })
    );
  });

  test('owner: negative defaultRentCentavos rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/rooms').doc('room-neg').set({
        label: 'Room 2',
        defaultRentCentavos: -100,
        createdAt: serverTs(),
      })
    );
  });

  test('owner: float defaultRentCentavos rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/rooms').doc('room-float').set({
        label: 'Room 2',
        defaultRentCentavos: 350.5,
        createdAt: serverTs(),
      })
    );
  });

  test('owner: forged room createdAt rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA
        .collection('landlords/landlord-a/rooms')
        .doc('room-forged')
        .set({
          label: 'Room 2',
          createdAt: new Date('2020-01-01T00:00:00Z'), // fixed, not server time
        })
    );
  });

  // =========================================================================
  // OCCUPANTS: consent is enforced
  // =========================================================================
  test('owner: occupant without consentAt rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/occupants').doc('occ-noconsent').set({
        roomId: 'room-1',
        fullName: 'No Consent',
        mobile: '09171234567',
        moveInDate: '2026-06-01',
        consentVersion: 'v1',
        createdAt: serverTs(),
      })
    );
  });

  test('owner: occupant with consentAt (server time) accepted', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertSucceeds(
      dbA.collection('landlords/landlord-a/occupants').doc('occ-ok').set({
        roomId: 'room-1',
        fullName: 'Ok Tenant',
        mobile: '09171234567',
        moveInDate: '2026-06-01',
        consentAt: serverTs(),
        consentVersion: 'v1',
        createdAt: serverTs(),
      })
    );
  });

  test('owner: occupant pointing at missing room rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/occupants').doc('occ-ghost').set({
        roomId: 'does-not-exist',
        fullName: 'Ghost',
        mobile: '09171234567',
        moveInDate: '2026-06-01',
        consentAt: serverTs(),
        consentVersion: 'v1',
        createdAt: serverTs(),
      })
    );
  });

  test('owner: forged occupant consentAt rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA
        .collection('landlords/landlord-a/occupants')
        .doc('occ-forged')
        .set({
          roomId: 'room-1',
          fullName: 'Forged',
          mobile: '09171234567',
          moveInDate: '2026-06-01',
          consentAt: new Date('2020-01-01T00:00:00Z'),
          consentVersion: 'v1',
          createdAt: serverTs(),
        })
    );
  });

  test('owner: occupant identity immutable on update', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.doc('landlords/landlord-a/occupants/occ-1').update({
        roomId: 'room-2',
      })
    );
  });

  // =========================================================================
  // LEASES
  // =========================================================================
  test('owner: create lease with valid data', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertSucceeds(
      dbA.collection('landlords/landlord-a/leases').doc('lease-2').set({
        occupantId: 'occ-1',
        roomId: 'room-1',
        startDate: '2026-11-01',
        endDate: '2027-05-01',
        rentCentavos: 350000,
        dueDay: 5,
        depositCentavos: 700000,
        createdAt: serverTs(),
      })
    );
  });

  test('owner: dueDay 29 rejected (short-month guard)', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/leases').doc('lease-day29').set({
        occupantId: 'occ-1',
        roomId: 'room-1',
        startDate: '2026-11-01',
        endDate: '2027-05-01',
        rentCentavos: 350000,
        dueDay: 29,
        depositCentavos: 700000,
        createdAt: serverTs(),
      })
    );
  });

  test('owner: lease with endDate before startDate rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/leases').doc('lease-badrange').set({
        occupantId: 'occ-1',
        roomId: 'room-1',
        startDate: '2027-05-01',
        endDate: '2026-11-01',
        rentCentavos: 350000,
        dueDay: 5,
        depositCentavos: 700000,
        createdAt: serverTs(),
      })
    );
  });

  test('owner: lease pointing at missing occupant rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/leases').doc('lease-ghost').set({
        occupantId: 'no-such-occupant',
        roomId: 'room-1',
        startDate: '2026-11-01',
        endDate: '2027-05-01',
        rentCentavos: 350000,
        dueDay: 5,
        depositCentavos: 700000,
        createdAt: serverTs(),
      })
    );
  });

  // =========================================================================
  // READINGS
  // =========================================================================
  test('owner: meter going backwards without reset flag rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/readings').doc('read-back').set({
        roomId: 'room-1',
        type: 'electricity',
        period: '2026-07',
        previousValue: 1312,
        currentValue: 1200, // backwards, no flag
        rateCentavosPerUnit: 1250,
        createdAt: serverTs(),
      })
    );
  });

  test('owner: meter reset flag allows backwards reading', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertSucceeds(
      dbA.collection('landlords/landlord-a/readings').doc('read-reset').set({
        roomId: 'room-1',
        type: 'electricity',
        period: '2026-07',
        previousValue: 1312,
        currentValue: 1200,
        rateCentavosPerUnit: 1250,
        meterReset: true,
        createdAt: serverTs(),
      })
    );
  });

  test('owner: invalid meter type enum rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/readings').doc('read-gas').set({
        roomId: 'room-1',
        type: 'gas',
        period: '2026-07',
        previousValue: 0,
        currentValue: 1,
        rateCentavosPerUnit: 100,
        createdAt: serverTs(),
      })
    );
  });

  test('owner: float meter value rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/readings').doc('read-float').set({
        roomId: 'room-1',
        type: 'water',
        period: '2026-07',
        previousValue: 85,
        currentValue: 92.5,
        rateCentavosPerUnit: 3000,
        createdAt: serverTs(),
      })
    );
  });

  test('owner: negative meter value rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/readings').doc('read-neg').set({
        roomId: 'room-1',
        type: 'water',
        period: '2026-07',
        previousValue: -5,
        currentValue: 92,
        rateCentavosPerUnit: 3000,
        createdAt: serverTs(),
      })
    );
  });

  // =========================================================================
  // BILLS: forged totals rejected
  // =========================================================================
  test('owner: bill total != parts sum rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/bills').doc('lease-1_2026-07').set({
        leaseId: 'lease-1',
        roomId: 'room-1',
        period: '2026-07',
        dueDate: '2026-07-05',
        rentCentavos: 350000,
        electricityCentavos: 90000,
        waterCentavos: 21000,
        totalCentavos: 500000, // forged: parts sum to 461000
        paidCentavos: 0,
      })
    );
  });

  test('owner: valid bill create accepted', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertSucceeds(
      dbA.collection('landlords/landlord-a/bills').doc('lease-1_2026-07').set({
        leaseId: 'lease-1',
        roomId: 'room-1',
        period: '2026-07',
        dueDate: '2026-07-05',
        rentCentavos: 350000,
        electricityCentavos: 90000,
        waterCentavos: 21000,
        totalCentavos: 461000,
        paidCentavos: 0,
      })
    );
  });

  test('owner: bill with non-zero paidCentavos at create rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.collection('landlords/landlord-a/bills').doc('lease-1_2026-08').set({
        leaseId: 'lease-1',
        roomId: 'room-1',
        period: '2026-08',
        dueDate: '2026-08-05',
        rentCentavos: 350000,
        electricityCentavos: 0,
        waterCentavos: 0,
        totalCentavos: 350000,
        paidCentavos: 100, // must start at 0
      })
    );
  });

  test('owner: bill cannot raise paidCentavos past total on update', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.doc('landlords/landlord-a/bills/lease-1_2026-06').update({
        paidCentavos: 500000, // over the 461000 total
      })
    );
  });

  test('owner: bill identity fields immutable on update', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(
      dbA.doc('landlords/landlord-a/bills/lease-1_2026-06').update({
        rentCentavos: 999999,
      })
    );
  });

  // =========================================================================
  // PAYMENTS: append-only + invariants
  // =========================================================================
  test('owner: valid payment batch (payment + bill update) accepted', async () => {
    await seedLandlord(env, 'landlord-a');
    const batch = dbA.batch();
    batch.set(dbA.doc('landlords/landlord-a/payments/p-valid'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 461000,
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
    });
    batch.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 461000,
    });
    await assertSucceeds(batch.commit());
  });

  test('owner: overpayment rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    const batch = dbA.batch();
    batch.set(dbA.doc('landlords/landlord-a/payments/p-over'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 461001, // one centavo over the total
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
    });
    batch.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 461001,
    });
    await assertFails(batch.commit());
  });

  test('owner: payment that does not raise bill rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    // Payment alone, no bill update in the same batch.
    await assertFails(
      dbA.doc('landlords/landlord-a/payments/p-lazy').set({
        billId: 'lease-1_2026-06',
        amountCentavos: 100000,
        paidAt: serverTs(),
        method: 'cash',
        createdAt: serverTs(),
      })
    );
  });

  test('owner: payment for missing bill rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    const batch = dbA.batch();
    batch.set(dbA.doc('landlords/landlord-a/payments/p-ghost'), {
      billId: 'lease-1_1999-01', // does not exist
      amountCentavos: 100,
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
    });
    batch.update(dbA.doc('landlords/landlord-a/bills/lease-1_1999-01'), {
      paidCentavos: 100,
    });
    await assertFails(batch.commit());
  });

  test('owner: payment replay (same id twice) fails', async () => {
    await seedLandlord(env, 'landlord-a');
    const batch = dbA.batch();
    batch.set(dbA.doc('landlords/landlord-a/payments/p-replay'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 461000,
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
    });
    batch.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 461000,
    });
    await assertSucceeds(batch.commit());

    // Replay: same document id again.
    const batch2 = dbA.batch();
    batch2.set(dbA.doc('landlords/landlord-a/payments/p-replay'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 461000,
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
    });
    await assertFails(batch2.commit());
  });

  test('owner: payment delete rejected without deletion flag', async () => {
    await seedLandlord(env, 'landlord-a');
    const batch = dbA.batch();
    batch.set(dbA.doc('landlords/landlord-a/payments/p-del'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 461000,
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
    });
    batch.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 461000,
    });
    await assertSucceeds(batch.commit());

    await assertFails(dbA.doc('landlords/landlord-a/payments/p-del').delete());
  });

  test('owner: void a payment (with bill rollback batch) accepted', async () => {
    await seedLandlord(env, 'landlord-a');
    const batch = dbA.batch();
    batch.set(dbA.doc('landlords/landlord-a/payments/p-void'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 461000,
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
    });
    batch.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 461000,
    });
    await assertSucceeds(batch.commit());

    const voidBatch = dbA.batch();
    voidBatch.update(dbA.doc('landlords/landlord-a/payments/p-void'), {
      voidedAt: serverTs(),
    });
    voidBatch.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 0,
    });
    await assertSucceeds(voidBatch.commit());
  });

  test('owner: void a voided payment rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    // First valid payment
    const b1 = dbA.batch();
    b1.set(dbA.doc('landlords/landlord-a/payments/p-void2'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 461000,
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
    });
    b1.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 461000,
    });
    await assertSucceeds(b1.commit());
    // First void
    const b2 = dbA.batch();
    b2.update(dbA.doc('landlords/landlord-a/payments/p-void2'), {
      voidedAt: serverTs(),
    });
    b2.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 0,
    });
    await assertSucceeds(b2.commit());
    // Second void must fail (voidedAt already set)
    const b3 = dbA.batch();
    b3.update(dbA.doc('landlords/landlord-a/payments/p-void2'), {
      voidedAt: serverTs(),
    });
    await assertFails(b3.commit());
  });

  test('owner: non-void update on payment rejected', async () => {
    await seedLandlord(env, 'landlord-a');
    const b1 = dbA.batch();
    b1.set(dbA.doc('landlords/landlord-a/payments/p-immutable'), {
      billId: 'lease-1_2026-06',
      amountCentavos: 461000,
      paidAt: serverTs(),
      method: 'cash',
      createdAt: serverTs(),
    });
    b1.update(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06'), {
      paidCentavos: 461000,
    });
    await assertSucceeds(b1.commit());

    await assertFails(
      dbA.doc('landlords/landlord-a/payments/p-immutable').update({
        amountCentavos: 100, // changing amount is forbidden
      })
    );
  });

  // =========================================================================
  // ACCOUNT DELETION FLAG
  // =========================================================================
  test('owner: cannot delete subcollection docs before deletionRequestedAt', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(dbA.doc('landlords/landlord-a/rooms/room-1').delete());
    await assertFails(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06').delete());
  });

  test('owner: can delete subcollection docs after deletionRequestedAt', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertSucceeds(
      dbA.doc('landlords/landlord-a').update({ deletionRequestedAt: serverTs() })
    );
    await assertSucceeds(dbA.doc('landlords/landlord-a/rooms/room-1').delete());
    await assertSucceeds(dbA.doc('landlords/landlord-a/occupants/occ-1').delete());
    await assertSucceeds(dbA.doc('landlords/landlord-a/leases/lease-1').delete());
    await assertSucceeds(dbA.doc('landlords/landlord-a/bills/lease-1_2026-06').delete());
    await assertSucceeds(dbA.doc('landlords/landlord-a').delete());
  });

  test('owner: cannot delete root landlord doc without flag', async () => {
    await seedLandlord(env, 'landlord-a');
    await assertFails(dbA.doc('landlords/landlord-a').delete());
  });

  // =========================================================================
  // IDOR: landlord B cannot touch landlord A's data
  // =========================================================================
  test('IDOR: landlord B cannot read A’s docs', async () => {
    await seedLandlord(env, 'landlord-a');
    await seedLandlord(env, 'landlord-b');
    await assertFails(dbB.doc('landlords/landlord-a').get());
    await assertFails(dbB.doc('landlords/landlord-a/rooms/room-1').get());
    await assertFails(dbB.collection('landlords/landlord-a/rooms').get());
    await assertFails(dbB.collection('landlords/landlord-a/payments').get());
    await assertFails(dbB.collection('landlords/landlord-a/photos').get());
  });

  test('IDOR: landlord B cannot create under A’s path', async () => {
    await seedLandlord(env, 'landlord-a');
    await seedLandlord(env, 'landlord-b');
    await assertFails(
      dbB.collection('landlords/landlord-a/rooms').doc('x').set({
        label: 'evil',
        createdAt: serverTs(),
      })
    );
    await assertFails(
      dbB.collection('landlords/landlord-a/occupants').doc('x').set({
        roomId: 'room-1',
        fullName: 'Evil',
        mobile: '09170000000',
        moveInDate: '2026-06-01',
        consentAt: serverTs(),
        consentVersion: 'v1',
        createdAt: serverTs(),
      })
    );
  });

  test('IDOR: landlord B cannot delete A’s docs even with own flag', async () => {
    await seedLandlord(env, 'landlord-a');
    await seedLandlord(env, 'landlord-b');
    // B sets their own deletion flag, then tries to delete A's doc.
    await assertSucceeds(
      dbB.doc('landlords/landlord-b').update({ deletionRequestedAt: serverTs() })
    );
    await assertFails(dbB.doc('landlords/landlord-a/rooms/room-1').delete());
  });

  // =========================================================================
  // NO RECURSIVE WILDCARD ALLOW
  // =========================================================================
  test('rules: no broad recursive wildcard allow exists', async () => {
    await seedLandlord(env, 'landlord-a');
    // A recursive-wildcard rule would let nonsense sub-collections be read.
    // Probes: an unmatched collection group and an even-segment document ref
    // in an unrecognized subcollection. Deny-by-default must reject both
    // (a broad `match /landlords/{uid}/{doc=**}` allow would let these through).
    await assertFails(dbA.collection('landlords/landlord-a/does-not-exist-as-collection').get());
    await assertFails(dbA.doc('landlords/landlord-a/not-a-real-subcollection/xyz').get());
  });

  // =========================================================================
  // Runner
  // =========================================================================
  let passed = 0;
  let failed = 0;
  for (const t of tests) {
    // Clean slate per test so earlier test state can't change outcomes
    // (e.g. a fully-paid bill would make a later "valid payment" fail).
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

  console.log('\n' + passed + ' passed, ' + failed + ' failed of ' + tests.length);
  if (failed > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error('Rules test run crashed:', e);
  process.exitCode = 1;
});
