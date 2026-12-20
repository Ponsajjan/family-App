-- Announcements: venue, dates, contact and moderation status.
-- startDate/endDate get a temporary default so any existing rows can take the
-- NOT NULL columns; the default is dropped straight after.
ALTER TABLE "Announcement" ADD COLUMN "venue" TEXT,
ADD COLUMN "mapLink" TEXT,
ADD COLUMN "startDate" TEXT NOT NULL DEFAULT '1970-01-01',
ADD COLUMN "endDate" TEXT NOT NULL DEFAULT '1970-01-01',
ADD COLUMN "startTime" TEXT,
ADD COLUMN "endTime" TEXT,
ADD COLUMN "contactName" TEXT,
ADD COLUMN "contactPhone" TEXT,
ADD COLUMN "status" TEXT NOT NULL DEFAULT 'pending',
ADD COLUMN "approvedAt" TIMESTAMP(3);

ALTER TABLE "Announcement" ALTER COLUMN "startDate" DROP DEFAULT,
ALTER COLUMN "endDate" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "Announcement_authId_status_endDate_idx" ON "Announcement"("authId", "status", "endDate");
