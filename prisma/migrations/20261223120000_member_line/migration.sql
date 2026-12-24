-- Additive. Joining the line now needs an account. A member's place carries their id, and its guest_key is derived
-- from that id (sha256 of 'member:' || id), so the existing unique (guest_key, business_date) and the once-per-run key
-- of timer_run_joins hold per account too. Places taken anonymously before this keep their cookie hash and no
-- member_id: still readable, still leavable from their own cookie, archived and cleared by the usual rollover. None of
-- them is ever handed to whoever signs in on that browser.
-- AlterTable
ALTER TABLE "queue_entries" ADD COLUMN "member_id" VARCHAR(36);

-- CreateIndex
CREATE UNIQUE INDEX "queue_entries_member_id_business_date_key" ON "queue_entries"("member_id", "business_date");

-- AddForeignKey
ALTER TABLE "queue_entries" ADD CONSTRAINT "queue_entries_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A member's place is keyed by their own account and by nothing else.
ALTER TABLE "queue_entries"
  ADD CONSTRAINT "queue_entries_member_key" CHECK ("member_id" IS NULL OR "guest_key" = encode(sha256(convert_to('member:' || "member_id", 'UTF8')), 'hex'));
