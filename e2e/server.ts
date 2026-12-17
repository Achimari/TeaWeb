// The server the browser checks run against: the same standalone build CI ships, on a PostgreSQL database made for
// this run, migrated from nothing and dropped when the run ends. The app's own database is never opened.
import { spawn } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';
import { testDatabase } from '../tests/helpers/database.ts';

const app = '.next/standalone';
for (const [from, to] of [['.next/static', `${app}/.next/static`], ['public', `${app}/public`]]) { rmSync(to, { recursive: true, force: true }); cpSync(from, to, { recursive: true }); }
const database = await testDatabase({ name: process.env.TEA_E2E_DB });
const server = spawn(process.execPath, [`${app}/server.js`], { stdio: 'inherit', env: { ...process.env, DATABASE_URL: database.connectionString } });
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.on(signal, () => server.kill());
server.on('exit', async (code) => { await database.drop(); process.exit(code ?? 0); });
