-- When the single push notification for an announcement was sent.
ALTER TABLE "Announcement" ADD COLUMN "notifiedAt" TIMESTAMP(3);
