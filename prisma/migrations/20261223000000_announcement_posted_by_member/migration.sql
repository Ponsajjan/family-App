-- Link an announcement to the member who posted it. Older rows keep only the name.
ALTER TABLE "Announcement" ADD COLUMN "postedById" INTEGER;

ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_postedById_fkey"
  FOREIGN KEY ("postedById") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;
