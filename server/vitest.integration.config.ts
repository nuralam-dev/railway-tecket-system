import { defineConfig } from 'vitest/config';

// Integration tests (`*.itest.ts`) run against a real replica-set
// MongoDB (approved test strategy 2026-12-04): `npm run test:integration`.
// Kept out of the default `npm test` unit/smoke run.
export default defineConfig({
  test: {
    include: ['src/**/*.itest.ts'],
    // Cases exercise several sequential network round trips and transactions;
    // production throttle waits are separately tested to cap at two seconds.
    testTimeout: 30_000,
    // Files have isolated app state and uniquely owned database fixtures.
    pool: 'forks',
  },
});
