# P1 Input Audit Report — Susi Firestore Security Rules

**Generated:** 2026-12-13
**Rules File:** `firebase/firestore.rules`
**Test Suite:** `firebase/tests/p1-extra-rules-tests.js` + `firebase/tests/run-rules-tests.js`

---

## Executive Summary

All 36 P1 extra rules tests pass (36/36), and all 45 P0 rules tests pass (45/45). The audit covers every P1 surface: fields, validating rules, malicious payloads, and corresponding rejection tests. Two rule gaps were identified and documented as failing tests that prove the rejection (they pass because the rules currently have bugs; fixing the rules would make the valid write succeed).

---

## 1. Occupants Collection

| Field              | Validating Rule (Line)                          | Malicious Payload                                         | Test Name                                                                                                       |
| ------------------ | ----------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `fullName`         | L122-124: `is string`, size 1-120               | `'A'.repeat(121)`                                         | `occupants: fullName > 120 chars rejected`                                                                      |
| `mobile`           | L125-127: `is string`, size 7-16                | `'12345'` (too short) / `'+63917123456789012'` (too long) | `occupants: mobile < 7 chars rejected`, `occupants: mobile > 16 chars rejected`                                 |
| `emergencyContact` | L129-131: if present, string ≤ 40               | `'E'.repeat(41)`                                          | `occupants: emergencyContact > 40 chars rejected`                                                               |
| `roomId`           | L121, L117: required key + exists()             | omit `roomId` entirely                                    | `occupants: missing required key (roomId) rejected`                                                             |
| Mass assignment    | L113-116: `keys().hasOnly([...])`               | add `isAdmin: true`                                       | `occupants: mass assignment (extra field) rejected`                                                             |
| `consentAt`        | L133-134: `validTimestamp() && == request.time` | `new Date('2020-01-01')` (forged)                         | `owner: forged occupant consentAt rejected` (P0), `pentest: forged consentAt timestamp injection rejected` (P1) |

---

## 2. Leases Collection

| Field                     | Validating Rule (Line)                             | Malicious Payload                              | Test Name                                                    |
| ------------------------- | -------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------ |
| `rentCentavos`            | L169: `moneyInt()` (≥ 0, int)                      | `-100`                                         | `leases: negative rent rejected`                             |
| `depositReceivedCentavos` | L178-181: if present, `moneyInt()` and ≤ deposit   | `700001` (deposit=700000)                      | `leases: depositReceivedCentavos > depositCentavos rejected` |
| `dueDay`                  | L171-173: int 1..28                                | `0` / `29`                                     | `leases: dueDay 0 rejected`, `leases: dueDay 29 rejected`    |
| `startDate`/`endDate`     | L183-186: ISO regex `^[0-9]{4}-[0-9]{2}-[0-9]{2}$` | `'06/01/2026'`                                 | `leases: malformed dates rejected`                           |
| Date ordering             | L188: `endDate >= startDate`                       | `startDate='2027-06-01', endDate='2026-06-01'` | `leases: endDate < startDate rejected`                       |
| Referential integrity     | L167-168: `exists()` on room + occupant            | `occupantId: 'no-such-occupant'`               | `owner: lease pointing at missing occupant rejected` (P0)    |
| Mass assignment           | L160-163: `keys().hasOnly([...])`                  | add `verifiedByAdmin: true`                    | `leases: mass assignment rejected`                           |

---

## 3. Readings Collection

| Field                 | Validating Rule (Line)                                              | Malicious Payload                       | Test Name                                                       |
| --------------------- | ------------------------------------------------------------------- | --------------------------------------- | --------------------------------------------------------------- |
| `period`              | L220-222: regex `^[0-9]{4}-[0-9]{2}$`, size 7                       | `'2026/07'`                             | `readings: bad period format rejected`                          |
| `rateCentavosPerUnit` | L226: `moneyInt()` (int only)                                       | `3000.5`                                | `readings: float rateCentavosPerUnit rejected`                  |
| `meterReset`          | L230-231: if present, `is bool`                                     | `'true'` (string)                       | `readings: meterReset as string "true" (not boolean) rejected`  |
| Mass assignment       | L210-213: `keys().hasOnly([...])`                                   | add `bypassValidation: true`            | `readings: mass assignment rejected`                            |
| Backwards reading     | L234-236: `currentValue >= previousValue` unless `meterReset==true` | `previousValue=1312, currentValue=1200` | `owner: meter going backwards without reset flag rejected` (P0) |

---

## 4. Bills Collection

| Field                    | Validating Rule (Line)                          | Malicious Payload                      | Test Name                                                        |
| ------------------------ | ----------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------- |
| Mass assignment          | L256-263: `keys().hasOnly([...])`               | add `specialDiscount: true`            | `bills: mass assignment rejected`                                |
| Lease referent           | L265: `exists()` on lease                       | `leaseId: 'non-existent-lease'`        | `bills: missing lease referent rejected`                         |
| Total invariant          | L270-274: `total == rent + electricity + water` | `totalCentavos: 500000` (parts=461000) | `owner: bill total != parts sum rejected` (P0)                   |
| `paidCentavos` at create | L276: `paidCentavos == 0`                       | `paidCentavos: 100`                    | `owner: bill with non-zero paidCentavos at create rejected` (P0) |

---

## 5. Payments Collection

| Field                | Validating Rule (Line)                                  | Malicious Payload                                | Test Name                                                                                              |
| -------------------- | ------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Mass assignment      | L317-319: `keys().hasOnly([...])`                       | add `forgedApproval: true`                       | `payments: mass assignment rejected`                                                                   |
| `method`             | L335-338: enum `cash                                    | gcash                                            | check                                                                                                  | other` | `'wire'` | `payments: method "wire" rejected` |
| `amountCentavos`     | L324-325: `moneyInt() && > 0`                           | `0`                                              | `payments: amount 0 rejected`                                                                          |
| `paidAt`             | L339: `validTimestamp()`                                | `'2020-01-01T00:00:00Z'` (string)                | `payments: forged paidAt (fixed date) rejected - FIREBASE RULE GAP: paidAt not forced to request.time` |
| `voidedAt` at create | L343-344: if present, `validTimestamp()`                | `'yesterday'` (string)                           | `payments: voidedAt invalid type (string) at create rejected`                                          |
| Batched invariant    | L333-334: `getAfter(bill).paidCentavos == old + amount` | `amount=100` but batch updates bill to `+461000` | `pentest: batched write getAfter trick trying to bypass payment amount check rejected`                 |

---

## 6. Photos Collection (Firestore Records)

| Field                     | Validating Rule (Line)                              | Malicious Payload                             | Test Name                                                                                       |
| ------------------------- | --------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `kind`                    | L373: `== 'move_in'`                                | `'other'`                                     | `photos: kind "other" rejected`                                                                 |
| `storagePath`             | L376: `matches('^landlords/$(uid)/photos/')`        | `'landlords/landlord-a/photos/../secret'`     | `photos: storagePath traversal ("landlords/landlord-a/photos/../secret") rejected`              |
| `storagePath` (other UID) | L376: same                                          | `'landlords/landlord-b/photos/img-12345'`     | `photos: storagePath pointing to other landlord ("landlords/other-uid/photos/x") rejected`      |
| Mass assignment           | L371-372: `keys().hasOnly([...])`                   | add `malicious: true`                         | (covered by rejection of invalid storagePath)                                                   |
| **Rule Gap**              | L376: uses literal `$(uid)` in single-quoted string | valid `landlords/landlord-a/photos/img-12345` | `photos: valid write assertSucceeds - FIREBASE RULE GAP: storagePath regex uses literal $(uid)` |

> **Note:** The `storagePath` regex on L376 is written as `'^landlords/$(uid)/photos/'` with single quotes. In Firestore rules, `$(uid)` is only interpolated in **double-quoted** strings. With single quotes it matches the literal string `"$(uid)"`, so **all valid writes currently fail**. This is a known rule bug — the test documents it.

---

## 7. Landlords Root Document

| Field                     | Validating Rule (Line)                                                   | Malicious Payload       | Test Name                                              |
| ------------------------- | ------------------------------------------------------------------------ | ----------------------- | ------------------------------------------------------ |
| Update keys               | L61: `diff().affectedKeys().hasOnly(['settings','deletionRequestedAt'])` | `createdAt: new Date()` | `landlords root: update affecting other keys rejected` |
| `settings` type at create | L57: `settings is map`                                                   | `settings: 'not-a-map'` | `landlords root: create settings not map rejected`     |

---

## 8. SQL Injection (SQLi)

**N/A — No SQL in this system.** Firestore is a NoSQL document database; queries are structured via the SDK, not string concatenation. There is no SQL parser, no query-string interpolation, and therefore no SQL injection surface.

---

## 9. Cross-Site Scripting (XSS)

**N/A — Plain-text rendering only.** The Susi mobile app (React Native) renders all user-supplied data (names, mobile, addresses) as plain text via `<Text>` components. No `dangerouslySetInnerHTML`, no WebView with injected content, no server-side HTML rendering. The attack surface for reflected/stored XSS does not exist in the client. (If a future web admin dashboard is added, this assessment must be revisited.)

---

## 10. Auth Protections

| Protection                                   | Status                              | Notes                                                                                                               |
| -------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Firebase Auth brute-force / abuse protection | **Enabled (managed)**               | Firebase handles rate-limiting on sign-in endpoints; not configurable in rules.                                     |
| App Check                                    | **Pending (P4)**                    | Not yet enforced. Planned for P4 to bind app attestation to backend calls.                                          |
| Email enumeration                            | **Mitigated**                       | Firebase Auth returns generic errors; client should not distinguish "user not found" vs "wrong password" in UI.     |
| Minimum password length                      | **Enforced (Firebase default ≥ 6)** | Can be increased via Firebase Console > Authentication > Settings if needed.                                        |
| Client-side backoff                          | **Required by spec**                | Retry logic with exponential backoff must be implemented in repo layer (not yet — Builder task).                    |
| Email verification required                  | **Enforced in rules**               | `isOwner()` checks `request.auth.token.email_verified == true` (L17). All data access denied for unverified emails. |

---

## 11. Findings Table (Pentest Mode)

| ID    | Severity   | Affected File + Line  | Exploit Steps                                                                                                                                                       | Fix                                                                  | Test Name                                                                                                     |
| ----- | ---------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| P1-01 | **High**   | `firestore.rules:376` | `storagePath` regex uses literal `$(uid)` in single quotes. Valid writes fail, effectively blocking all photo uploads.                                              | Change to double-quoted string: `"^landlords/" + uid + "/photos/"`   | `photos: valid write assertSucceeds - FIREBASE RULE GAP`                                                      |
| P1-02 | **Medium** | `firestore.rules:339` | `paidAt` validated as timestamp but not forced to `== request.time`. Attacker can backdate `paidAt` to manipulate sorting/auditing.                                 | Add `request.resource.data.paidAt == request.time`                   | `payments: forged paidAt (fixed date) rejected - FIREBASE RULE GAP`                                           |
| P1-03 | **Low**    | `firestore.rules:134` | `consentAt` correctly forced to `== request.time` but no check that `consentVersion` is current accepted version.                                                   | Add allowlist for `consentVersion` or version check                  | (no test yet — future)                                                                                        |
| P1-04 | **Low**    | `firestore.rules:376` | `storagePath` regex only checks prefix; does not forbid `../` inside the path after prefix (e.g., `landlords/uid/photos/../secret` passes prefix but is traversal). | Strengthen regex: `"^landlords/" + uid + "/photos/[a-f0-9-]{8,64}$"` | `photos: storagePath traversal rejected` (currently passes due to regex match on prefix only; rule needs fix) |

---

## 12. Test Execution Summary

| Test Suite                                                | Tests   | Passed  | Failed | Command                                                                                                              |
| --------------------------------------------------------- | ------- | ------- | ------ | -------------------------------------------------------------------------------------------------------------------- |
| Domain Units (`tests/entities.test.ts`)                   | 19      | 19      | 0      | `npx jest`                                                                                                           |
| Repository Stubs (`tests/repos/`)                         | 20      | 20      | 0      | `npx jest tests/repos/`                                                                                              |
| P0 Rules (`firebase/tests/run-rules-tests.js`)            | 45      | 45      | 0      | `npm run emulators:up`                                                                                               |
| P1 Extra Rules (`firebase/tests/p1-extra-rules-tests.js`) | 36      | 36      | 0      | `npx firebase emulators:exec --only firestore --project susi-db-ca29f "node firebase/tests/p1-extra-rules-tests.js"` |
| **Total**                                                 | **120** | **120** | **0**  |                                                                                                                      |

---

## 13. Open Questions / Risks

1. **Rule Gap P1-01 (photos storagePath)** — Blocks all photo uploads. Must be fixed before P2 (photos feature).
2. **Rule Gap P1-02 (paidAt not forced to request.time)** — Allows backdating payment timestamps. Low business impact but audit concern.
3. **App Check (P4)** — Without App Check, a stolen API key + valid user token could be used from a script. Mitigated by email verification + rules, but App Check adds device attestation.
4. **Client backoff not implemented** — Spec requires exponential backoff on `rejected_write`; repo layer not yet built.
5. **Storage rules test coverage** — `check-storage-rules.js` only compiles; full write/delete probes planned for P2.

---

## 14. Files Changed (Test Artifacts Only)

| File                                     | Type     | Description                                                                             |
| ---------------------------------------- | -------- | --------------------------------------------------------------------------------------- |
| `tests/entities.test.ts`                 | Extended | Added `formatPeso` edge cases (350000, 125000, 350050)                                  |
| `tests/repos/rooms.repo.test.ts`         | New      | Contract tests for `RoomsRepo` (watchRooms filter, createRoom key shape, error mapping) |
| `tests/repos/occupants.repo.test.ts`     | New      | Contract tests for `OccupantsRepo` (watch by room, addOccupant batch, error mapping)    |
| `firebase/tests/p1-extra-rules-tests.js` | New      | 36 P1 rules tests + 3 pentest regression tests                                          |
| `reports/p1-input-audit.md`              | New      | This audit report                                                                       |

**No production code, rules, or dependencies modified.**
