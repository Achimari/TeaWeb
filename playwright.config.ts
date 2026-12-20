// Browser regression checks (e2e/). They run the production build on a throwaway database of their own, made on the
// server in TEST_DATABASE_URL (e2e/server.ts):
//   npm run build && npm run test:e2e
import 'dotenv/config';
import { defineConfig } from '@playwright/test';
import { throwawayName, throwawayUrl } from './tests/helpers/database';

const PORT = 3210;
// Named once here; Playwright hands its environment to the workers, so every check knows which database is this run's.
process.env.TEA_E2E_DB ??= throwawayName('e2e');
throwawayUrl(process.env.TEA_E2E_DB); // refuses to start on anything else
export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, browserName: 'chromium' },
  webServer: [{
    command: 'node --experimental-strip-types e2e/server.ts',
    url: `http://localhost:${PORT}/api/state`,
    reuseExistingServer: false,
    timeout: 60_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 }, // time to drop the database
    env: { PORT: String(PORT), HOSTNAME: 'localhost', TEA_E2E_DB: process.env.TEA_E2E_DB, BUSINESS_TIMEZONE: process.env.BUSINESS_TIMEZONE ?? 'Europe/Riga',
      // Throwaway values for this local server only.
      BETTER_AUTH_SECRET: 'browser-checks-only-'.repeat(3), ADMIN_BOOTSTRAP_KEY: 'browser-checks-admin-key-'.repeat(2) },
  }, {
    // HTTPS in front of it, the way Caddy fronts production (e2e/https-proxy.ts); e2e/smoke-https.spec.ts uses it.
    command: 'node --experimental-strip-types e2e/https-proxy.ts',
    url: 'https://localhost:3443/api/state',
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
    timeout: 30_000,
    env: { HTTPS_PORT: '3443', UPSTREAM_PORT: String(PORT) },
  }],
});
