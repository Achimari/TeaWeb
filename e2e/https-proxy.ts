// A TLS-terminating proxy in front of the e2e server, shaped like Caddy in production: it keeps the public Host,
// sets X-Forwarded-For/-Proto, and streams responses unbuffered. The certificate is self-signed for localhost, made
// fresh by openssl for this run and deleted with it.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { request as httpRequest } from 'node:http';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const port = Number(process.env.HTTPS_PORT ?? 3443), upstream = Number(process.env.UPSTREAM_PORT ?? 3210);
const dir = mkdtempSync(join(tmpdir(), 'tea-tls-'));
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1',
  '-keyout', join(dir, 'key.pem'), '-out', join(dir, 'cert.pem')], { stdio: 'ignore' });
const tls = { key: readFileSync(join(dir, 'key.pem')), cert: readFileSync(join(dir, 'cert.pem')) };
rmSync(dir, { recursive: true, force: true });

const handle: Parameters<typeof createServer>[1] = (incoming, outgoing) => {
  const headers = { ...incoming.headers, 'x-forwarded-proto': 'https', 'x-forwarded-for': String(incoming.headers['x-forwarded-for'] ?? incoming.socket.remoteAddress) };
  const proxied = httpRequest({ host: 'localhost', port: upstream, method: incoming.method, path: incoming.url, headers }, (answer) => {
    outgoing.writeHead(answer.statusCode ?? 502, answer.headers);
    answer.pipe(outgoing);
  });
  proxied.on('error', () => { if (!outgoing.headersSent) outgoing.writeHead(502); outgoing.end(); });
  incoming.pipe(proxied);
};
// Both loopback addresses, never a public interface: "localhost" may resolve to either.
for (const host of ['127.0.0.1', '::1']) createServer(tls, handle).listen(port, host);
