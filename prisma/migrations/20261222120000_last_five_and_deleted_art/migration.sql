-- Additive. Last five: every timer run and who joined the line while it ran. Deleted stickers: a tombstone column.
-- AlterTable
ALTER TABLE "artworks" ADD COLUMN     "deleted_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "timer_runs" (
    "version" INTEGER NOT NULL,
    "label" VARCHAR(24) NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL,
    "deadline" TIMESTAMPTZ(3) NOT NULL,
    "cancelled_at" TIMESTAMPTZ(3),

    CONSTRAINT "timer_runs_pkey" PRIMARY KEY ("version")
);

-- CreateTable
CREATE TABLE "timer_run_joins" (
    "id" BIGSERIAL NOT NULL,
    "run_version" INTEGER NOT NULL,
    "guest_key" CHAR(64) NOT NULL,
    "display_name" VARCHAR(24) NOT NULL,
    "joined_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "timer_run_joins_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "timer_runs_deadline_idx" ON "timer_runs"("deadline");

-- CreateIndex
CREATE INDEX "timer_run_joins_run_version_joined_at_id_idx" ON "timer_run_joins"("run_version", "joined_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "timer_run_joins_run_version_guest_key_key" ON "timer_run_joins"("run_version", "guest_key");

-- AddForeignKey
ALTER TABLE "timer_run_joins" ADD CONSTRAINT "timer_run_joins_run_version_fkey" FOREIGN KEY ("run_version") REFERENCES "timer_runs"("version") ON DELETE CASCADE ON UPDATE CASCADE;


-- Rules Prisma's schema language cannot express, as in the earlier migrations.
ALTER TABLE "timer_runs"
  ADD CONSTRAINT "timer_runs_window" CHECK ("deadline" > "started_at"),
  ADD CONSTRAINT "timer_runs_duration" CHECK ("duration_ms" BETWEEN 1000 AND 3600000);
-- A deleted drawing's strokes are erased: a community row may carry no art once (and only once) it is deleted.
ALTER TABLE "artworks" DROP CONSTRAINT "artworks_consistent";
ALTER TABLE "artworks"
  ADD CONSTRAINT "artworks_consistent" CHECK (
    ("kind" = 'original' AND "author_id" IS NULL AND "submission_key" IS NULL AND "art" IS NULL)
    OR ("kind" = 'community' AND "author_id" IS NOT NULL AND "submission_key" IS NOT NULL AND ("art" IS NOT NULL OR "deleted_at" IS NOT NULL))
  );
