# Deploy The Tea Party

The app is a Next.js site with server API routes and a PostgreSQL database (Prisma ORM 7). It is self-hosted on a droplet behind Caddy: on every push to `main`, `.github/workflows/deploy.yml` runs the checks, builds a standalone Node server (`output: 'standalone'`), and ships it to the droplet, where a forced-command receiver replaces the release and restarts the container. Use Node 24 (see `.nvmrc`). Do not configure a static export: the line, the timer and their live updates need the server.

There is only one mode now: the shared line and the shared timer in PostgreSQL. There is no browser-only preview and no `NEXT_PUBLIC_TEA_MODE`. If the database is unreachable, the site says so and disables joining and the timer.

## Checks before a release

CI runs these; run them locally before pushing schema changes:

```bash
npm ci                                   # also generates Prisma Client
npm run lint
npm run typecheck
npm test                                 # needs TEST_DATABASE_URL (a PostgreSQL server; see README)
npm audit --omit=dev --audit-level=high
npm run build
```

In CI, `npm test` uses a PostgreSQL 17 service container (`TEST_DATABASE_URL` in the workflow). No secret is needed for it.

## One-time setup on the droplet (you need SSH access as root)

These steps are not in the repository because they change the droplet itself.

1. **PostgreSQL.** Install PostgreSQL 14 or newer on the droplet (for example `apt install postgresql`), or use a managed PostgreSQL that the droplet can reach. Create a database and a role for the app with a long random password:

   ```sql
   CREATE ROLE tea WITH LOGIN PASSWORD '<long random password>';
   CREATE DATABASE tea OWNER tea;
   ```

   Keep PostgreSQL listening on localhost (or a private network) only; the app is its only client. The droplet has 961 MiB of RAM and already runs another app, so keep PostgreSQL's settings modest (the app opens at most 5 pooled connections plus one listening connection per server process).

2. **Environment for the app container.** The live app reads `/opt/teaweb/.env` (mode 600, root) through `env_file` in `/opt/teaweb/compose.yml`, compose project `teaweb`, container `teaweb`. They are read when the container is created, so after changing any of them **recreate** the container (see [Changing the runtime settings](#changing-the-runtime-settings)); a plain restart keeps the old values:

   ```text
   DATABASE_URL=postgresql://tea:<password>@<host>:5432/tea
   BUSINESS_TIMEZONE=Europe/Riga
   BETTER_AUTH_SECRET=<at least 32 random characters: openssl rand -base64 32>
   # optional: LINE_CAPACITY=500
   # only while setting up the first admin, see below: ADMIN_BOOTSTRAP_KEY=<openssl rand -base64 32>
   ```

   If PostgreSQL runs on the droplet's host and the app in a container, `<host>` is the host as seen from the container (for example `host.docker.internal` with `--add-host=host.docker.internal:host-gateway`, or the Docker bridge gateway), and PostgreSQL must accept that address in `pg_hba.conf`. Never put `DATABASE_URL`, `BETTER_AUTH_SECRET` or `ADMIN_BOOTSTRAP_KEY` in Git or in a `NEXT_PUBLIC_` variable.

   `BETTER_AUTH_SECRET` signs members' session cookies. Without it (or if it is under 32 characters) the site runs, but nobody can register, sign in, publish or place a mark. Keep it the same across restarts and server processes; changing it signs everyone out and does nothing else. This is exactly what production ran into until 20 December 2026: the secret had never been added to `.env`, so the site served the book with `accounts:false` while every deploy reported a healthy container. `/api/ready` and the post-deploy check now fail on it.

3. **Create the tables.** Run the migrations once now, and again after any release that adds a file under `prisma/migrations/`. The standalone release does not include the Prisma CLI, so run it from a checkout with access to the database. From your machine, through an SSH tunnel:

   ```bash
   ssh -N -L 15432:localhost:5432 root@206.81.29.175 &       # if PostgreSQL is on the droplet
   DATABASE_URL="postgresql://tea:<password>@localhost:15432/tea" npx prisma migrate deploy
   ```

   `prisma migrate deploy` (Prisma 7.10.0) applies only pending migrations, never resets data, and records what it applied in `_prisma_migrations`.

   `20261223120000_member_line` (December 2026) makes the line account-only. It adds a nullable `queue_entries.member_id` (foreign key to `users`, cascading), a unique `(member_id, business_date)` and a check that a member's `guest_key` is `sha256('member:' + member_id)`. It changes no existing row: places taken anonymously before it keep `member_id` null and stay on the roster and in Last five, and the previous release still runs against it.

4. **Caddy.** The existing `reverse_proxy` to the app is enough. Two behaviours this app relies on are Caddy's defaults: it passes the `Host` header through (used for the same-origin check on writes), and it sets `X-Forwarded-For` to the real client address, ignoring any value the client sent (used for rate limits). Server-Sent Events at `/api/events` stream through `reverse_proxy` as they are; do not add response buffering in front of it.

5. **Remove the old build-time variables.** The repository variables `TEA_MODE` and `BUSINESS_TIMEZONE` that the old workflow read are no longer used and can be deleted from the GitHub repository settings.

## Changing the runtime settings

The canonical origin is `https://tea.achimari.top`, served by Caddy on the NoOr droplet (`206.81.29.175`) to `127.0.0.1:3002`.

1. Check what the running container has, by presence and length only (never print a value):

   ```bash
   docker exec teaweb node -e 'const s=v=>!v?"absent":v.length<32?"too short":"length valid";
     console.log({ databaseConfigured: Boolean(process.env.DATABASE_URL), authSecret: s(process.env.BETTER_AUTH_SECRET), bootstrapKey: s(process.env.ADMIN_BOOTSTRAP_KEY) })'
   ```

2. Back up and edit `/opt/teaweb/.env` on the host (`cp -p .env backups/env-$(date -u +%Y%m%dT%H%M%SZ).bak`). To add a secret without it ever leaving the host: `printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -base64 48 | tr -d '\n')" >> /opt/teaweb/.env`.
3. Recreate only the app, the same way the receiver does:

   ```bash
   cd /opt/teaweb && docker compose --project-name teaweb up -d --force-recreate --wait teaweb
   ```

4. Verify from anywhere: `node scripts/check-release.mjs https://tea.achimari.top`.

## Release readiness

`GET /api/ready` is read-only. It names the release (`release`, the commit CI built) and checks each layer separately: `line` (queue and timer tables), `book` (every table the book, the pot, accounts, sessions and the admin claim use) and `accounts` (`open`, `config` when the secret is absent or short, `data` when the member tables can't be read). It answers 200 only when all are healthy. `?bootstrap=1` adds `bootstrap: claimable | off`, for an operator setting up an admin.

| What you see | What it means |
| --- | --- |
| `accounts: "config"` | `BETTER_AUTH_SECRET` is absent or under 32 characters in the container. Fix `.env`, then recreate. |
| `line: true`, `book: false` | The app's database has not had the graffiti migration, or the app and the migrator use different databases. Compare `DATABASE_URL` in `.env` with the one the receiver migrates. |
| `release` is not the pushed commit | The container is serving an older release (it was not recreated). |
| 403 with `code: "origin"` on a write | The public Origin and the Host Caddy forwards disagree. Caddy must pass `Host` through unchanged. |
| A 200 register followed by a guest on `/api/account` | The browser refused the cookie (not HTTPS, or a proxy rewrote `Set-Cookie`), or the secret changed between requests (two containers with different secrets). |

Every API failure is logged as one sanitized line: `[tea] <route> <config|data|unexpected> <ErrorClass>`. Values, queries and request details are never logged. Clients get the same kinds as stable codes: `accounts-off`, `data`, `unexpected`, plus `invalid`, `taken`, `credentials`, `key-refused`, `signed-out`, `origin` and `rate-limited`.

CI deploys only after `e2e/smoke-https.spec.ts` passes: the standalone build behind a TLS proxy, on a throwaway migrated database, registers, reloads, signs out and in, claims admin once and checks the member cookie is `Secure; HttpOnly; SameSite=Lax`. After shipping, CI runs `scripts/check-release.mjs https://tea.achimari.top "$GITHUB_SHA"` and fails the run if the live site does not serve that commit with every layer healthy.

### Staging checklist

Use the same standalone artifact behind HTTPS, a disposable database and a one-time test key; never production data.

1. `npm run build && npx playwright test e2e/smoke-https.spec.ts` (or the same steps by hand against your staging origin).
2. In two browsers: register in A (Create account), reload, sign out, sign in. Check duplicate usernames, a short password and a wrong password show inline errors.
3. In A, claim admin with the test key: the card says you look after the book; a second claim says the key didn't work; `/api/ready?bootstrap=1` reports `off`.
4. In A, open a mark's **Look after this mark** and hide, restore and take a mark off the pot; B shows each change within a moment. In B (a member), no moderation controls appear and a direct request returns 403.
5. Demote A with SQL (below) and repeat step 4 in A: the server refuses and A's controls go away after the next read.

## The first admin

Admins can take marks off the teapot, hide them from the book and put them back. Nobody is one until the first claims it:

1. Set `ADMIN_BOOTSTRAP_KEY` in `/opt/teaweb/.env` to a fresh random value (`openssl rand -base64 32`; anything under 32 characters is ignored) and recreate the app (above). `node scripts/check-release.mjs https://tea.achimari.top '' --bootstrap` confirms a key is ready to claim.
2. On the site, create an account (or sign in), open it from the top right corner, paste the key under **Admin key** and choose **Claim admin**. The role, the key's single use and a fresh session are one database transaction: either all happen or none do. Every other session of that account is signed out.
3. Remove `ADMIN_BOOTSTRAP_KEY` from `.env` and recreate. It has been used and can't be used again; the database keeps only its SHA-256.

**When the claim form isn't there.** A signed-in member sees **Admin key** only while a key is configured, at least 32 characters long, and unclaimed. It is absent on purpose when the key is missing, short or already used, and for an admin.

**If the answer to a claim gets lost** (the connection dropped), the card says it can't confirm the claim. The old session may already be replaced: sign in again with the same username and password. If the claim went through you are the admin; if not, the key is still unused and you can claim again. Never deploy another key just because an answer was lost.

**Moderation** lives in the book: an admin opens **Look after this mark** under any mark to take it off the teapot, hide it from everyone or put it back. Every action re-reads the role on the server.

**Recovery.** There is no email, so a lost password can't be reset from the site. If the admin's account is lost, or another admin is needed, repeat the steps with a new key: each key works exactly once. To take the role away, run this on the database (it applies to the next request):

```sql
UPDATE users SET role = 'member' WHERE username = '<username>';
```

If a key may have leaked before it was claimed, replace or remove it and recreate the app.

## Moving an existing Supabase line (only if a live Supabase database exists)

The old workflow built in `demo` mode unless the `TEA_MODE` repository variable was `supabase`, so check that variable first: in `demo` mode every visitor's line lived only in their own browser and there is nothing to move.

If a Supabase project did hold the live line:

1. You need its Postgres connection string (Supabase dashboard → **Connect**; the session pooler or direct connection, ending in `?sslmode=require`). Its default `postgres` user can read `public.queue_entries` and `public.daily_archive`; nothing is written there.
2. Create and migrate the new database first (steps 1–3 above).
3. Dry run, then copy:

   ```bash
   SUPABASE_DB_URL="postgresql://postgres...?sslmode=require" DATABASE_URL="postgresql://tea:...@localhost:15432/tea" node scripts/import-from-supabase.mjs
   SUPABASE_DB_URL="..." DATABASE_URL="..." node scripts/import-from-supabase.mjs --apply
   ```

   The copy runs in one transaction and skips rows that are already there, so re-running is harmless. Guest keys are copied unchanged: they are hashes of the old `tea_guest` cookie, so those places stay readable as anonymous ones (new places need an account).
4. Supabase is left exactly as it was. Delete that project yourself only once you are satisfied; nothing here deletes it.

## After deploying

Open the site over HTTPS and check, ideally in two browsers (or one normal and one private window):

1. The teapot and cup render; turning works.
2. `/api/state` returns JSON with a `line` and a `timer`, not a 503.
3. In one browser, as a guest, open the line: it shows the roster and **Sign in to join**. Sign in (or create an account) in each browser with different accounts and press **Join as …**: both show the same ordered line and total. Sign the same account in on a second device: it shows the same place, not a new one.
4. As the admin, start the timer in one: the other (a guest) shows the same countdown within a moment and "Only an admin can start the timer." in its timer panel. Stop it in the other: the first clears.
5. Open the cup: Last five, the people who joined while the last finished timer ran (or "No timer has finished yet").
6. The book opens on its first two pages. Create an account, publish a drawing and add it to the teapot: the other browser shows it within a moment, and both still show it after a reload.

7. `node scripts/check-release.mjs https://tea.achimari.top <commit>` passes (CI runs it after every deploy).

If an API request fails, check `docker logs teaweb` for `[tea]` lines: each names the route and whether the failure was configuration, data or unexpected.

## Rollback

**Code.** Re-run the Deploy workflow for the previous good commit (Actions → Deploy → Run workflow on that commit, or revert and push). The receiver backs up the database, applies pending migrations only, and recreates the container. Migrations are additive, so an older release runs against a newer schema.

**Data.** Kept separately. The receiver writes a `pg_dump` (custom format) to `/opt/teaweb/backups` before every migration and keeps the five newest. To restore one, stop the app, restore, then start it:

```bash
cd /opt/teaweb && docker compose --project-name teaweb stop teaweb
docker compose --project-name teaweb exec -T postgres pg_restore -U tea -d tea --clean --if-exists < backups/teaweb-<stamp>.dump
docker compose --project-name teaweb up -d --wait teaweb
```

Restoring a dump discards everything written since it was taken (line places, marks, accounts), so use it only to undo a bad migration. `.env` backups sit beside the dumps as `env-<stamp>.bak`.

## Limits

- The pot holds the 20 originals plus 8 members' drawings at a time; an admin frees a place by taking a mark off. The book has no limit of its own: a member can publish 60 drawings a day, each at most 96 KB.
- Registrations are limited to 20 an hour per address, sign-ins to 30 per 10 minutes per address and 15 per username, admin claims to 5 per 15 minutes.
- Writes are rate-limited per client address in the database (shared by every process); reads per process. The daily capacity (500 by default) bounds the line whatever the traffic.
- Live updates hold one connection per open page and one database `LISTEN` connection per server process. That is fine for one droplet; on many servers PostgreSQL's notifications still reach every process, but each needs its own listening connection.
