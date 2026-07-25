import { prisma } from "../prisma";
import { GROUP_LOOKUP, GROUPS, type GroupDefinition, type GroupSlug } from "../groups";
import { scrapeGroup, type ScrapeResult, type ScrapedSample } from "../scraper";
import { GroupSlug as PrismaGroupSlug } from "@prisma/client";
import { computeHaplogroupDistribution } from "../stats";
import { extractHaplogroupRoot } from "../haplogroup";

const toPrismaSlug = (slug: GroupSlug): PrismaGroupSlug =>
  slug.toUpperCase() as PrismaGroupSlug;

type RefreshOptions = {
  dryRun?: boolean;
};

const ensureGroupRecord = async (definition: GroupDefinition) => {
  await prisma.geneticGroup.upsert({
    where: { slug: toPrismaSlug(definition.slug) },
    create: {
      slug: toPrismaSlug(definition.slug),
      title: definition.title,
      description: definition.subtitle,
      sourceUrl: definition.sourceUrl,
      flagAsset: definition.flag
    },
    update: {
      title: definition.title,
      description: definition.subtitle,
      sourceUrl: definition.sourceUrl,
      flagAsset: definition.flag
    }
  });
};

export const ensureSeedData = async () => {
  await Promise.all(GROUPS.map((group) => ensureGroupRecord(group)));

  const groupsNeedingSeed = await prisma.geneticGroup.findMany({
    select: {
      slug: true,
      _count: {
        select: {
          samples: true
        }
      }
    }
  });

  const missingSamples = groupsNeedingSeed
    .filter((group) => group._count.samples === 0)
    .map((group) => group.slug.toLowerCase() as GroupSlug);

  for (const slug of missingSamples) {
    try {
      await refreshGroupData(slug, { dryRun: false });
    } catch (error) {
      console.error(`[seed] Failed to bootstrap data for ${slug}`, error);
    }
  }
};

const recordScrapeRun = async (groupId: number, status: "PENDING" | "SUCCESS" | "FAILURE", error?: string) => {
  return prisma.scrapeRun.create({
    data: {
      groupId,
      status,
      error: error ?? null,
      finishedAt: status === "PENDING" ? null : new Date()
    }
  });
};

const replaceSamples = async (groupId: number, samples: ScrapeResult["samples"]) => {
  await prisma.$transaction([
    prisma.sample.deleteMany({ where: { groupId } }),
    prisma.sample.createMany({
      data: samples.map((sample) => ({
        groupId,
        projectCode: sample.projectCode,
        participant: sample.participant,
        haplogroupRoot: sample.haplogroupRoot ?? extractHaplogroupRoot(sample.haplogroup),
        haplogroup: sample.haplogroup,
        paternalAncestor: sample.paternalAncestor,
        region: sample.region,
        markers: sample.markers
      }))
    })
  ]);
};

/**
 * Returns true when the group's sourceUrl points to a valid, scrapable
 * FamilyTreeDNA project page (i.e. the URL contains a real project name
 * after "/public/").
 */
const hasScrapableSource = (definition: GroupDefinition): boolean => {
  try {
    const url = new URL(definition.sourceUrl);
    // /public/ with nothing after it (or just a trailing slash) means
    // there's no FTDNA project configured for this group.
    const segments = url.pathname.replace(/\/+$/, "").split("/");
    const publicIdx = segments.indexOf("public");
    return publicIdx >= 0 && publicIdx < segments.length - 1;
  } catch {
    return false;
  }
};

export const refreshGroupData = async (group: GroupSlug, options: RefreshOptions = {}) => {
  const definition = GROUP_LOOKUP[group];
  if (!definition) {
    throw new Error(`Unknown group: ${group}`);
  }

  if (group === "nakhche") {
    const childGroups: GroupSlug[] = ["chechen", "ingush", "tushin", "khevsur"];
    for (const child of childGroups) {
      await refreshGroupData(child, options).catch((err) => {
        console.warn(`[refresh] Skipped sub-group ${child}: ${err instanceof Error ? err.message : err}`);
      });
    }
    return {
      group: "nakhche" as GroupSlug,
      samples: [],
      fetchedAt: new Date(),
      status: "OK" as const
    };
  }

  await ensureGroupRecord(definition);

  // Skip scraping for groups that don't have a real FTDNA project URL.
  // Their data is managed exclusively via manual import.
  if (!hasScrapableSource(definition)) {
    console.log(`[scraper] ${group}: no scrapable source URL configured — skipping.`);
    return {
      group,
      samples: [],
      fetchedAt: new Date(),
      status: "OK" as const
    };
  }

  const groupRecord = await prisma.geneticGroup.findUniqueOrThrow({
    where: { slug: toPrismaSlug(definition.slug) }
  });

  const pendingRun = await recordScrapeRun(groupRecord.id, "PENDING");

  try {
    const scrapeResult = await scrapeGroup(group);
    console.log(
      `[scraper] ${group} status=${scrapeResult.status} rows=${scrapeResult.samples.length} (source: ${definition.sourceUrl})`
    );

    if (scrapeResult.status !== "OK" || scrapeResult.samples.length === 0) {
      const existing = await prisma.sample.count({ where: { groupId: groupRecord.id } });
      const reason =
        scrapeResult.reason ?? "Source returned no usable results.";

      await prisma.scrapeRun.update({
        where: { id: pendingRun.id },
        data: { status: "FAILURE", error: reason, finishedAt: new Date() }
      });

      if (existing > 0) {
        // Data already exists — keep it intact and return gracefully.
        console.warn(`[scraper] ${group}: ${reason} Keeping ${existing} existing samples unchanged.`);
        return {
          group,
          samples: [],
          fetchedAt: new Date(),
          status: scrapeResult.status
        };
      }

      // No existing data either — this is a genuine problem only on first seed.
      throw new Error(reason);
    }

    if (!options.dryRun) {
      await replaceSamples(groupRecord.id, scrapeResult.samples);
      await prisma.geneticGroup.update({
        where: { id: groupRecord.id },
        data: { updatedAt: new Date() }
      });
    }

    await prisma.scrapeRun.update({
      where: { id: pendingRun.id },
      data: {
        status: "SUCCESS",
        finishedAt: new Date()
      }
    });

    return scrapeResult;
  } catch (error) {
    console.error(`[scraper] ${group} refresh failed`, error);
    await prisma.scrapeRun.update({
      where: { id: pendingRun.id },
      data: {
        status: "FAILURE",
        error: error instanceof Error ? error.message : "Unknown error",
        finishedAt: new Date()
      }
    }).catch(() => { /* run may already be updated above */ });
    throw error;
  }
};

export const refreshAllGroups = async (options: RefreshOptions = {}) => {
  const results = [];
  for (const group of GROUPS) {
    if (group.slug === "nakhche") continue;
    const result = await refreshGroupData(group.slug, options).catch((error) => {
      console.error(`Failed to refresh ${group.slug}`, error);
      return null;
    });
    if (result) {
      results.push(result);
    }
  }
  return results;
};

/**
 * Ingest an operator-provided dataset (e.g. a member CSV export from a private
 * FamilyTreeDNA project). Unlike a scrape, a non-empty import is an intentional
 * replacement and is allowed to overwrite the group's samples.
 */
export const importGroupData = async (group: GroupSlug, samples: ScrapedSample[]) => {
  const definition = GROUP_LOOKUP[group];
  if (!definition) {
    throw new Error(`Unknown group: ${group}`);
  }
  if (samples.length === 0) {
    throw new Error("No valid samples found in the uploaded file.");
  }

  await ensureGroupRecord(definition);
  const groupRecord = await prisma.geneticGroup.findUniqueOrThrow({
    where: { slug: toPrismaSlug(definition.slug) }
  });

  const run = await recordScrapeRun(groupRecord.id, "PENDING");
  try {
    await replaceSamples(groupRecord.id, samples);
    await prisma.geneticGroup.update({
      where: { id: groupRecord.id },
      data: { updatedAt: new Date() }
    });
    await prisma.scrapeRun.update({
      where: { id: run.id },
      data: { status: "SUCCESS", finishedAt: new Date() }
    });
    return { group, count: samples.length };
  } catch (error) {
    await prisma.scrapeRun.update({
      where: { id: run.id },
      data: {
        status: "FAILURE",
        error: error instanceof Error ? error.message : "Import failed",
        finishedAt: new Date()
      }
    });
    throw error;
  }
};

export const getGroupData = async (group: GroupSlug) => {
  const definition = GROUP_LOOKUP[group];
  if (!definition) {
    throw new Error(`Unknown group: ${group}`);
  }

  if (group === "nakhche") {
    const allSamples = await prisma.sample.findMany({
      include: { group: true },
      orderBy: { updatedAt: "desc" }
    });

    const runs = await prisma.scrapeRun.findMany({
      orderBy: { startedAt: "desc" },
      take: 1
    });
    const latestRun = runs[0];

    return {
      group: "nakhche" as GroupSlug,
      lastRun: latestRun
        ? {
            status: latestRun.status,
            error: latestRun.error,
            finishedAt: (latestRun.finishedAt ?? latestRun.startedAt).toISOString()
          }
        : null,
      timestamp: new Date().toISOString(),
      sampleSize: allSamples.length,
      title: definition.title,
      description: definition.subtitle,
      sourceUrl: definition.sourceUrl,
      flagAsset: definition.flag,
      samples: allSamples.map((sample) => ({
        id: `nakhche-${sample.id}`,
        dbId: sample.id,
        projectCode: sample.projectCode,
        haplogroup: sample.haplogroup,
        haplogroupRoot: sample.haplogroupRoot ?? extractHaplogroupRoot(sample.haplogroup),
        participant: sample.participant,
        paternalAncestor: sample.paternalAncestor,
        region: sample.region,
        markers: sample.markers as Record<string, string>,
        group: (sample.group.slug.toLowerCase() as GroupSlug),
        updatedAt: sample.updatedAt.toISOString()
      }))
    };
  }

  const groupRecord = await prisma.geneticGroup.findUnique({
    where: { slug: toPrismaSlug(definition.slug) },
    include: {
      samples: true,
      runs: { orderBy: { startedAt: "desc" }, take: 1 }
    }
  });

  if (!groupRecord) {
    return {
      group,
      timestamp: new Date().toISOString(),
      sampleSize: 0,
      samples: [],
      lastRun: null
    };
  }

  const latestRun = groupRecord.runs[0];

  return {
    group,
    lastRun: latestRun
      ? {
          status: latestRun.status,
          error: latestRun.error,
          finishedAt: (latestRun.finishedAt ?? latestRun.startedAt).toISOString()
        }
      : null,
    timestamp: groupRecord.updatedAt.toISOString(),
    sampleSize: groupRecord.samples.length,
    title: groupRecord.title,
    description: groupRecord.description,
    sourceUrl: groupRecord.sourceUrl,
    flagAsset: groupRecord.flagAsset,
    samples: groupRecord.samples.map((sample) => ({
      id: `${group}-${sample.id}`,
      dbId: sample.id,
      projectCode: sample.projectCode,
      haplogroup: sample.haplogroup,
      haplogroupRoot: sample.haplogroupRoot ?? extractHaplogroupRoot(sample.haplogroup),
      participant: sample.participant,
      paternalAncestor: sample.paternalAncestor,
      region: sample.region,
      markers: sample.markers as Record<string, string>,
      group,
      updatedAt: sample.updatedAt.toISOString()
    }))
  };
};

export const getGroupStats = async (group: GroupSlug) => {
  const definition = GROUP_LOOKUP[group];
  if (!definition) {
    throw new Error(`Unknown group: ${group}`);
  }

  if (group === "nakhche") {
    const allSamples = await prisma.sample.findMany();
    return {
      group: "nakhche" as GroupSlug,
      timestamp: new Date().toISOString(),
      sampleSize: allSamples.length,
      haplogroupDistribution: computeHaplogroupDistribution(allSamples)
    };
  }

  const groupRecord = await prisma.geneticGroup.findUnique({
    where: { slug: toPrismaSlug(definition.slug) },
    include: { samples: true }
  });

  if (!groupRecord || groupRecord.samples.length === 0) {
    return {
      group,
      timestamp: new Date().toISOString(),
      sampleSize: 0,
      haplogroupDistribution: []
    };
  }

  return {
    group,
    timestamp: groupRecord.updatedAt.toISOString(),
    sampleSize: groupRecord.samples.length,
    haplogroupDistribution: computeHaplogroupDistribution(groupRecord.samples)
  };
};

export const createSample = async (groupSlug: GroupSlug, data: {
  projectCode: string;
  participant?: string | null;
  haplogroup: string;
  haplogroupRoot?: string | null;
  paternalAncestor?: string | null;
  region?: string | null;
  markers: Record<string, string>;
}) => {
  const groupRecord = await prisma.geneticGroup.findUniqueOrThrow({
    where: { slug: toPrismaSlug(groupSlug) }
  });
  return prisma.sample.create({
    data: {
      groupId: groupRecord.id,
      projectCode: data.projectCode,
      participant: data.participant ?? null,
      haplogroup: data.haplogroup,
      haplogroupRoot: data.haplogroupRoot ?? extractHaplogroupRoot(data.haplogroup),
      paternalAncestor: data.paternalAncestor ?? null,
      region: data.region ?? null,
      markers: data.markers
    }
  });
};

export const updateSample = async (id: number, data: {
  projectCode?: string;
  participant?: string | null;
  haplogroup?: string;
  haplogroupRoot?: string | null;
  paternalAncestor?: string | null;
  region?: string | null;
  markers?: Record<string, string>;
}) => {
  return prisma.sample.update({
    where: { id },
    data: {
      projectCode: data.projectCode,
      participant: data.participant,
      haplogroup: data.haplogroup,
      haplogroupRoot: data.haplogroup ? (data.haplogroupRoot ?? extractHaplogroupRoot(data.haplogroup)) : data.haplogroupRoot,
      paternalAncestor: data.paternalAncestor,
      region: data.region,
      markers: data.markers
    }
  });
};

export const deleteSample = async (id: number) => {
  return prisma.sample.delete({
    where: { id }
  });
};

export const updateGroup = async (groupSlug: GroupSlug, data: {
  title?: string;
  description?: string | null;
  sourceUrl?: string;
  flagAsset?: string | null;
}) => {
  return prisma.geneticGroup.update({
    where: { slug: toPrismaSlug(groupSlug) },
    data: {
      title: data.title,
      description: data.description,
      sourceUrl: data.sourceUrl,
      flagAsset: data.flagAsset
    }
  });
};

export const getScrapeRuns = async (groupSlug: GroupSlug) => {
  const groupRecord = await prisma.geneticGroup.findUniqueOrThrow({
    where: { slug: toPrismaSlug(groupSlug) }
  });
  return prisma.scrapeRun.findMany({
    where: { groupId: groupRecord.id },
    orderBy: { startedAt: "desc" },
    take: 50
  });
};
