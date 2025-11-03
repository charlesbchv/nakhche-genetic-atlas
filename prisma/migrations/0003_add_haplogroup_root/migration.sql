-- Add haplogroupRoot column to samples for storing the major haplogroup branch
ALTER TABLE "Sample"
ADD COLUMN IF NOT EXISTS "haplogroupRoot" TEXT;
