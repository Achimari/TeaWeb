import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  // Self-hosted on a 1 GiB droplet behind Caddy. `standalone` traces the server
  // and only the dependencies it actually imports, so a release is ~100 MB
  // instead of a full node_modules tree, and the host needs no npm install.
  // This is not a static export: the API routes still run on a Node server.
  output: 'standalone',
  // The release fingerprint /api/ready reports: the commit CI built, or "local". Not a secret.
  env: { TEA_RELEASE: process.env.TEA_RELEASE ?? process.env.GITHUB_SHA ?? 'local' },
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  // The room, the stills and the model keep their names across releases, so Next serves them with max-age=0 and every
  // visit asks again. An hour fresh, then a day served from cache while it checks: a release shows within the hour.
  async headers() {
    const cache = [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }];
    return ['/models/:path*', '/still/:path*', '/room/:path*'].map((source) => ({ source, headers: cache }));
  },
  async redirects() { return [{ source: '/dashboard', destination: '/', permanent: false }]; },
};
export default nextConfig;
