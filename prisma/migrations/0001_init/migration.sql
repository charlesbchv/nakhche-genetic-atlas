-- Prisma-equivalent migration for PostgreSQL (runable via pgAdmin 4)
-- Creates enums, tables, indices, and foreign keys needed by the Nakh Genetic Atlas app.

-- Enums ---------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'GroupSlug') THEN
    CREATE TYPE "GroupSlug" AS ENUM ('CHECHEN', 'INGUSH', 'TUSHIN');
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ScrapeStatus') THEN
    CREATE TYPE "ScrapeStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILURE');
  END IF;
END$$;

-- Tables --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "GeneticGroup" (
  "id" SERIAL PRIMARY KEY,
  "slug" "GroupSlug" NOT NULL UNIQUE,
  "title" TEXT NOT NULL,
  "sourceUrl" TEXT NOT NULL,
  "flagAsset" TEXT,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Sample" (
  "id" SERIAL PRIMARY KEY,
  "projectCode" TEXT NOT NULL,
  "participant" TEXT,
  "haplogroup" TEXT NOT NULL,
  "region" TEXT,
  "markers" JSONB NOT NULL,
  "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "groupId" INTEGER NOT NULL REFERENCES "GeneticGroup" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "ScrapeRun" (
  "id" SERIAL PRIMARY KEY,
  "groupId" INTEGER NOT NULL REFERENCES "GeneticGroup" ("id") ON DELETE CASCADE,
  "status" "ScrapeStatus" NOT NULL,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finishedAt" TIMESTAMP(3),
  "error" TEXT
);

-- Indices -------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS "Sample_groupId_idx" ON "Sample" ("groupId");
CREATE INDEX IF NOT EXISTS "Sample_haplogroup_idx" ON "Sample" ("haplogroup");

-- Updated-at trigger (optional) ---------------------------------------------
-- Prisma updates updatedAt columns in application code. If you prefer
-- automatic server-side updates, uncomment the trigger below.
/*
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_genetic_group
BEFORE UPDATE ON "GeneticGroup"
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER set_updated_at_sample
BEFORE UPDATE ON "Sample"
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
*/
