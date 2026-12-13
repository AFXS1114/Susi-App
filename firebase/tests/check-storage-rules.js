/**
 * One-shot gate: verify firebase/storage.rules compiles and pushes to the
 * storage emulator. Full storage rule tests (write/delete probes) land with
 * P2 (photos). Run under:
 *
 *   npx firebase emulators:exec --only firestore,storage \
 *       --project susi-db-ca29f "node firebase/tests/check-storage-rules.js"
 *
 * (JDK 21+ required for firebase-tools; see P0 notes / Android Studio JBR.)
 */
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');

const PROJECT = 'susi-db-ca29f';
const storageRules = fs.readFileSync(path.resolve(__dirname, '..', 'storage.rules'), 'utf8');

async function main() {
  const env = await initializeTestEnvironment({
    projectId: PROJECT,
    storage: {
      rules: storageRules,
      host: '127.0.0.1',
      port: 9199,
    },
  });
  await env.cleanup();
  console.log('PASS  storage.rules compiles and pushed to storage emulator');
}

main().catch((e) => {
  console.error('FAIL  ' + (e && e.message ? e.message : String(e)));
  process.exitCode = 1;
});
