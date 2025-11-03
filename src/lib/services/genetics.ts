import { prisma } from "../prisma";
import { GROUP_LOOKUP, GROUPS, type GroupDefinition, type GroupSlug } from "../groups";
import { scrapeGroup, type ScrapeResult } from "../scraper";
import { GroupSlug as PrismaGroupSlug } from "@prisma/client";

const toPrismaSlug = (slug: GroupSlug): PrismaGroupSlug =>
  slug.toUpperCase() as PrismaGroupSlug;

const extractHaplogroupRoot = (value: string) => {
  const cleaned = value.replace(/\s+/g, "").toUpperCase();
  const match = cleaned.match(/^([A-Z]+)(\d+)?/);
  if (!match) {
    return null;
  }
  const [, letters, digits] = match;
  return `${letters}${digits ?? ""}`;
};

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

export const refreshGroupData = async (group: GroupSlug, options: RefreshOptions = {}) => {
  const definition = GROUP_LOOKUP[group];
  if (!definition) {
    throw new Error(`Unknown group: ${group}`);
  }

  await ensureGroupRecord(definition);

  const groupRecord = await prisma.geneticGroup.findUniqueOrThrow({
    where: { slug: toPrismaSlug(definition.slug) }
  });

  const pendingRun = await recordScrapeRun(groupRecord.id, "PENDING");

  try {
    const scrapeResult = await scrapeGroup(group);
    console.log(
      `[scraper] ${group} fetched ${scrapeResult.samples.length} samples (source: ${definition.sourceUrl})`
    );
    if (scrapeResult.samples.length > 0) {
      console.log(
        `[scraper] ${group} sample preview:`,
        scrapeResult.samples.slice(0, 3).map((sample) => ({
          projectCode: sample.projectCode,
          haplogroup: sample.haplogroup,
          region: sample.region,
          markersCount: Object.keys(sample.markers ?? {}).length
        }))
      );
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
    });
    throw error;
  }
};

export const refreshAllGroups = async (options: RefreshOptions = {}) => {
  const results = [];
  for (const group of GROUPS) {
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

export const getGroupData = async (group: GroupSlug) => {
  const definition = GROUP_LOOKUP[group];
  if (!definition) {
    throw new Error(`Unknown group: ${group}`);
  }

  const groupRecord = await prisma.geneticGroup.findUnique({
    where: { slug: toPrismaSlug(definition.slug) },
    include: { samples: true }
  });

  if (!groupRecord) {
    return {
      group,
      timestamp: new Date().toISOString(),
      sampleSize: 0,
      samples: []
    };
  }

  return {
    group,
    timestamp: groupRecord.updatedAt.toISOString(),
    sampleSize: groupRecord.samples.length,
    samples: groupRecord.samples.map((sample) => ({
      id: `${group}-${sample.projectCode}`,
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

  const counts = groupRecord.samples.reduce<Record<string, number>>((acc, sample) => {
    acc[sample.haplogroup] = (acc[sample.haplogroup] ?? 0) + 1;
    return acc;
  }, {});

  const sampleSize = groupRecord.samples.length;

  const haplogroupDistribution = Object.entries(counts)
    .map(([haplogroup, count]) => ({
      haplogroup,
      count,
      percentage: Math.round((count / sampleSize) * 100)
    }))
    .sort((a, b) => b.count - a.count);

  return {
    group,
    timestamp: groupRecord.updatedAt.toISOString(),
    sampleSize,
    haplogroupDistribution
  };
};
