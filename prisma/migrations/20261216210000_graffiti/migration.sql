-- CreateTable
CREATE TABLE "users" (
    "id" VARCHAR(36) NOT NULL,
    "name" VARCHAR(24) NOT NULL,
    "username" VARCHAR(20) NOT NULL,
    "email" VARCHAR(64) NOT NULL,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "role" VARCHAR(8) NOT NULL DEFAULT 'member',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" VARCHAR(36) NOT NULL,
    "token" VARCHAR(64) NOT NULL,
    "user_id" VARCHAR(36) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" VARCHAR(36) NOT NULL,
    "account_id" VARCHAR(64) NOT NULL,
    "provider_id" VARCHAR(32) NOT NULL,
    "user_id" VARCHAR(36) NOT NULL,
    "password" TEXT,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "id_token" TEXT,
    "access_token_expires_at" TIMESTAMPTZ(3),
    "refresh_token_expires_at" TIMESTAMPTZ(3),
    "scope" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verifications" (
    "id" VARCHAR(36) NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "artworks" (
    "id" VARCHAR(36) NOT NULL,
    "seq" SERIAL NOT NULL,
    "kind" VARCHAR(9) NOT NULL,
    "title" VARCHAR(40) NOT NULL,
    "author_id" VARCHAR(36),
    "submission_key" VARCHAR(36),
    "art" JSONB,
    "hidden_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "artworks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placements" (
    "artwork_id" VARCHAR(36) NOT NULL,
    "slot" VARCHAR(36) NOT NULL,
    "placed_by_id" VARCHAR(36) NOT NULL,
    "placed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "placements_pkey" PRIMARY KEY ("artwork_id")
);

-- CreateTable
CREATE TABLE "admin_claims" (
    "key_digest" CHAR(64) NOT NULL,
    "user_id" VARCHAR(36) NOT NULL,
    "claimed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_claims_pkey" PRIMARY KEY ("key_digest")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_key" ON "sessions"("token");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_provider_id_account_id_key" ON "accounts"("provider_id", "account_id");

-- CreateIndex
CREATE INDEX "verifications_identifier_idx" ON "verifications"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "artworks_seq_key" ON "artworks"("seq");

-- CreateIndex
CREATE UNIQUE INDEX "artworks_author_id_submission_key_key" ON "artworks"("author_id", "submission_key");

-- CreateIndex
CREATE UNIQUE INDEX "placements_slot_key" ON "placements"("slot");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artworks" ADD CONSTRAINT "artworks_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placements" ADD CONSTRAINT "placements_artwork_id_fkey" FOREIGN KEY ("artwork_id") REFERENCES "artworks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placements" ADD CONSTRAINT "placements_placed_by_id_fkey" FOREIGN KEY ("placed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_claims" ADD CONSTRAINT "admin_claims_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Rules Prisma's schema language cannot express, as in the first migration.
ALTER TABLE "users"
  ADD CONSTRAINT "users_username_form" CHECK ("username" ~ '^[a-z0-9_]{3,20}$'),
  ADD CONSTRAINT "users_role_known" CHECK ("role" IN ('member', 'admin'));
ALTER TABLE "artworks"
  ADD CONSTRAINT "artworks_consistent" CHECK (
    ("kind" = 'original' AND "author_id" IS NULL AND "submission_key" IS NULL AND "art" IS NULL)
    OR ("kind" = 'community' AND "author_id" IS NOT NULL AND "submission_key" IS NOT NULL AND "art" IS NOT NULL)
  ),
  ADD CONSTRAINT "artworks_title_length" CHECK (char_length("title") BETWEEN 1 AND 40);
-- An original may only take its own place; everyone else's drawings share c1 to c8.
ALTER TABLE "placements"
  ADD CONSTRAINT "placements_slot_known" CHECK ("slot" ~ '^c[1-8]$' OR ("slot" = "artwork_id" AND "slot" LIKE 'original-%'));
ALTER TABLE "admin_claims"
  ADD CONSTRAINT "admin_claims_digest_hex" CHECK ("key_digest" ~ '^[0-9a-f]{64}$');

-- The twenty marks the pot was first painted with, now the book's first pages. None is on the pot: it starts bare.
INSERT INTO "artworks" ("id", "seq", "kind", "title") VALUES
  ('original-watch', 1, 'original', 'On watch'),
  ('original-scrawl', 2, 'original', 'Scrawl'),
  ('original-crossed', 3, 'original', 'Crossed out'),
  ('original-bolt', 4, 'original', 'Bolt'),
  ('original-more', 5, 'original', 'Ещё (more)'),
  ('original-wave', 6, 'original', 'Wave'),
  ('original-number', 7, 'original', 'Number five'),
  ('original-eye', 8, 'original', 'The eye'),
  ('original-slashes', 9, 'original', 'Three slashes'),
  ('original-drips', 10, 'original', 'Red drips'),
  ('original-cup', 11, 'original', 'Hot cup'),
  ('original-tag', 12, 'original', 'T.P.'),
  ('original-arrows', 13, 'original', 'Two arrows'),
  ('original-orbit', 14, 'original', 'Orbit'),
  ('original-checker', 15, 'original', 'Checkers'),
  ('original-burst', 16, 'original', 'Burst'),
  ('original-stamp', 17, 'original', 'Double slash'),
  ('original-side', 18, 'original', 'Zigzag'),
  ('original-back', 19, 'original', 'Чай, sip slow'),
  ('original-front', 20, 'original', 'Tea, no rush')
ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('artworks', 'seq'), (SELECT max("seq") FROM "artworks"));
