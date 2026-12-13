# P1 Phase Plan: Auth, Rooms, Occupants

**Status**: Awaiting user approval ("go") to begin parallel work.

---

## 1. Scope (from spec Section 11)

| Deliverable                                                         | Gate                                           |
| ------------------------------------------------------------------- | ---------------------------------------------- |
| Sign up, log in, password reset, email verification                 | Input audit adapted for Firestore (Appendix B) |
| Rules, tests, repository layer, and UI for rooms, occupants, leases |                                                |
| Home and Rooms screens                                              |                                                |

---

## 2. Contracts (already in `src/contracts/entities.ts` — review and confirm)

### 2.1 Entity Types (Section 4 data model)

- `Landlord`, `LandlordSettings`
- `Room`, `Occupant`, `Lease`
- `Reading`, `Bill`, `Payment`, `PhotoRecord`
- `MeterType`, `PaymentMethod`, `PhotoKind`
- Derived: `RoomStatus`, `StatusInput`, `balanceOf`, `daysLate`, `roomStatus`

### 2.2 Bill Computation (Section 5)

- `BillComputationInput`, `BillComputation`, `computeBill()`, `meterCharge()`
- Spec example must pass: electricity 1240→1312 @ 1250 = 90,000; water 85→92 @ 3000 = 21,000; rent 350,000 → total 461,000

### 2.3 Repository Interfaces (Section 0A.4)

- `RoomsRepo`: `watchRooms`, `createRoom`, `updateRoom`, `archiveRoom`
- `OccupantsRepo`: `watchOccupantsByRoom`, `addOccupant` (batch: occupant + lease + first bill)
- `BillingRepo`: `watchCurrentPeriodBills`, `saveReadingAndBill`, `markPaid`, `onSyncState`

### 2.4 View Props (Section 0A.4: Designer builds Views, Builder wires containers)

- `HomeViewProps` — dashboard with overdue/collected/pending, needs-action list
- `RoomsViewProps` — filterable grid, status pills, onRoomPress, onAddRoom
- `RoomDetailViewProps` — tenant card, payment history, shortcuts
- `AddOccupantDetailsProps` — step 1: name, mobile, emergency, room, move-in
- `AddOccupantLeaseProps` — step 2: lease length, rent, deposit, due day, consent, photo slots
- `AddOccupantSuccessProps` — step 3: summary, deposit status, actions
- `MeterReadingViewProps` — live computation lines, summary, save
- `ReceiptViewProps` — share actions

> **All View props use typed `status: 'loading' | 'ready' | 'empty' | 'error'` for the required six states.**

---

## 3. Dependency Proposals for P1 (Rule 7: exact package, purpose, maintenance, pinned version)

| Package                          | Purpose                                                           | Maintenance                  | Pinned Version |
| -------------------------------- | ----------------------------------------------------------------- | ---------------------------- | -------------- |
| `@react-navigation/native`       | Stack + tab navigation for auth flow and main screens             | Active (React Navigation v7) | `^7.0.14`      |
| `@react-navigation/native-stack` | Native stack navigator (performance)                              | Active                       | `^7.1.1`       |
| `@react-navigation/bottom-tabs`  | Bottom tab bar (Home, Rooms, Bill, Receipt)                       | Active                       | `^7.2.0`       |
| `react-hook-form`                | Form state + validation for auth + add occupant flows             | Active, widely used          | `^7.53.1`      |
| `@hookform/resolvers`            | Zod resolver for react-hook-form                                  | Active                       | `^3.9.1`       |
| `uuid`                           | Client-generated payment IDs (idempotency keys)                   | Active                       | `^10.0.0`      |
| `date-fns`                       | Date formatting / manipulation (Asia/Manila TZ via `date-fns-tz`) | Active                       | `^4.1.0`       |
| `date-fns-tz`                    | Timezone support for Asia/Manila                                  | Active                       | `^3.2.0`       |

**Notes**:

- `expo-router` is already in P0 but we need the raw navigation primitives for non-file-based screens (auth stack, modal flows).
- `react-hook-form` + Zod keeps validation in one place (UX schema only; rules are the security boundary).
- `uuid` v4 for payment document IDs.
- `date-fns` + `date-fns-tz` instead of heavier libraries; ISO strings in Firestore, formatted in UI.

---

## 4. Batched Questions from Section 13 (answer all, then I'll start)

| #   | Question                                                                                                                       | My Recommendation                                                                                                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Blaze plan** — accept pay-as-you-go for Cloud Storage (photos) and Cloud Functions (account deletion, server-trusted logic)? | **No for P1**. Defer photos to P3; account deletion via `deletionRequestedAt` flag works in rules today. Avoid Blaze until we need it.                                                                 |
| 2   | **Firestore region** — which region did you choose? Acceptable for Philippines?                                                | **Tell me the region** (e.g., `asia-southeast1` or `asia-east1`). Cannot change later.                                                                                                                 |
| 3   | **Account deletion design** — approve `deletionRequestedAt` flag (current rules) or prefer Cloud Function?                     | **Approve flag approach**. Simpler, no Blaze needed, rules already written and tested.                                                                                                                 |
| 4   | **Email verification required before data access** — acceptable for non-technical landlords?                                   | **Yes**, per spec. Rules enforce `email_verified == true`. We'll show a friendly "Check your email" screen.                                                                                            |
| 5   | **App Check with Play Integrity** — acceptable? Effect on sideloaded/rooted devices?                                           | **Enable in monitor mode for P1**, enforce in P4. Debug tokens for emulators/dev builds. Sideloaded/rooted devices will fail enforced App Check — acceptable for V1.                                   |
| 6   | **Whole-number meter readings in V1** — acceptable? (Decimal kWh would need different invariant design.)                       | **Yes**. Spec says whole numbers; keeps bill math exact and rules-checkable.                                                                                                                           |
| 7   | **Meter reset handling** — how should a reset/replaced meter be billed?                                                        | **Consumption = currentValue** when `meterReset: true` (rule already implements this). No "previous meter" tracking in V1.                                                                             |
| 8   | **Retention period** for payment records after an occupant leaves?                                                             | **Tell me**. Needed for data export/deletion compliance (Philippine DPA).                                                                                                                              |
| 9   | Confirm **"Upcoming"** status and **5-day "Due soon"** window.                                                                 | **Confirmed** (already in `entities.ts`: `DUE_SOON_WINDOW_DAYS = 5`).                                                                                                                                  |
| 10  | Confirm **PHP** and **Asia/Manila** as only currency/timezone for V1.                                                          | **Confirmed** (already in `entities.ts` and rules).                                                                                                                                                    |
| 11  | Confirm Android package identifier (must match Firebase + `app.json`), and plan to add iOS later.                              | **`com.AFXS.susi`** (from P0 `app.json` / `google-services.json`). iOS later via EAS.                                                                                                                  |
| 12  | Confirm **Rules.md → Firebase mapping** (Section 1), especially "rate limiting" interpretation.                                | **Confirmed** — using Firebase Auth built-in abuse protections + App Check + email-enumeration protection + min password policy + client backoff. Per-route rate limits not possible on Firebase Auth. |
| 13  | **Subagent support** — which tool (Claude Code, Cursor, other)? Does it support true subagents?                                | **Claude Code** with `.claude/agents/` definitions (already created for builder/designer/qa).                                                                                                          |
| 14  | Approve **3 fix rounds** per finding before escalation, and **no subagent adds dependencies**?                                 | **Approved** — per spec Section 0A.7 and Rule 7.                                                                                                                                                       |
| 15  | Confirm pentesting limited to **local emulator**; tell me if you want a throwaway Firebase project for live tests later.       | **Local emulator only for P1–P3**. Throwaway project only if needed for P4 final review.                                                                                                               |

---

## 5. Parallel Work Breakdown (after "go")

| Branch                          | Agent        | Owns                                                                              | Key Tasks                                                                                                                    |
| ------------------------------- | ------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `test/p1-rules-auth-rooms`      | **Tester**   | `firebase/tests/**`                                                               | Write rules tests for Auth (sign up, login, reset, verification), rooms, occupants, leases per Section 10                    |
| `ui/p1-tokens-components-views` | **Designer** | `src/theme/`, `src/components/`, `src/screens/*View.tsx`, `src/i18n/locales/`     | Tokens, primitives (Button, Input, Card, Pill, Badge), all 8 View files with fixtures for 6 states each, translation strings |
| `feat/p1-builder-rules-repos`   | **Builder**  | `firebase/firestore.rules`, `src/repos/`, `src/hooks/`, `src/screens/*Screen.tsx` | Rules already green; implement repos, hooks, auth flow containers, wire Views                                                |

---

## 6. Gates Before "P1 Done" (Section 12)

- [ ] Rules tests pass (all collections: auth, rooms, occupants, leases)
- [ ] Input audit (Appendix B) for auth + rooms + occupants + leases
- [ ] Jest unit tests: bill computation, status logic, date/TZ handling
- [ ] ESLint clean, tsc clean
- [ ] Designer sign-off: all 6 states per View, accessibility, touch targets ≥48px, AA contrast
- [ ] Tester sign-off: no rule/test weakened, pentest no Critical/High unresolved
- [ ] Orchestrator: no ownership violations (`git diff --stat` per branch)

---

**Next step**: Reply with your answers to the 15 batched questions (or "go" with any overrides), and I'll launch the three subagents on their branches.
