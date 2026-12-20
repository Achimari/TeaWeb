// The same checks in WebKit: `npx playwright test -c playwright.webkit.config.ts`. WebKit keeps __Secure- cookies only
// over HTTPS, as production serves them, so it goes through the local HTTPS proxy. Chromium-only checks (CDP touch,
// Node fetch to the proxy, Tab to buttons, which Safari skips by default) are expected to fail here.
import base from './playwright.config';

const config = { ...base, use: { ...base.use, browserName: 'webkit' as const, baseURL: 'https://localhost:3443', ignoreHTTPSErrors: true } };
export default config;
