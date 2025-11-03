-- Add paternalAncestor field to Sample records
ALTER TABLE "Sample"
ADD COLUMN IF NOT EXISTS "paternalAncestor" TEXT;
