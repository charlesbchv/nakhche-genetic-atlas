import type { GeneticSample, HaplogroupStat } from "@/types/genetics";

type HaplogroupCarrier = Pick<GeneticSample, "haplogroup">;

/**
 * Derive the haplogroup distribution from a set of samples. Kept as a single
 * pure helper so the server stats endpoint, the server-rendered hero, and the
 * client dashboard all compute frequencies the same way and never drift.
 *
 * Percentages are rounded but corrected so the largest bucket absorbs the
 * rounding remainder, guaranteeing the visible values always sum to 100.
 */
export const computeHaplogroupDistribution = (
  samples: HaplogroupCarrier[]
): HaplogroupStat[] => {
  const sampleSize = samples.length;
  if (sampleSize === 0) {
    return [];
  }

  const counts = samples.reduce<Record<string, number>>((acc, sample) => {
    const key = sample.haplogroup?.trim() || "Unclassified";
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const distribution = Object.entries(counts)
    .map(([haplogroup, count]) => ({
      haplogroup,
      count,
      percentage: Math.round((count / sampleSize) * 100)
    }))
    .sort((a, b) => b.count - a.count || a.haplogroup.localeCompare(b.haplogroup));

  const rounded = distribution.reduce((sum, item) => sum + item.percentage, 0);
  if (distribution.length > 0 && rounded !== 100) {
    distribution[0].percentage += 100 - rounded;
  }

  return distribution;
};
