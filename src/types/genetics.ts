import type { GroupSlug } from "@/lib/groups";

export type MarkerMap = Record<string, string>;

export type GeneticSample = {
  id: string;
  dbId?: number;
  projectCode: string;
  haplogroup: string;
  haplogroupRoot?: string | null;
  participant?: string | null;
  paternalAncestor?: string | null;
  region?: string | null;
  markers: MarkerMap;
  group: GroupSlug;
  updatedAt: string;
};

export type HaplogroupStat = {
  haplogroup: string;
  count: number;
  percentage: number;
};

export type ScrapeRunInfo = {
  status: "PENDING" | "SUCCESS" | "FAILURE";
  error?: string | null;
  finishedAt: string;
};

export type GroupResponse = {
  group: GroupSlug;
  timestamp: string;
  sampleSize: number;
  title?: string | null;
  description?: string | null;
  sourceUrl?: string | null;
  flagAsset?: string | null;
  samples: GeneticSample[];
  lastRun?: ScrapeRunInfo | null;
};

export type StatsResponse = {
  group: GroupSlug;
  timestamp: string;
  sampleSize: number;
  haplogroupDistribution: HaplogroupStat[];
};
