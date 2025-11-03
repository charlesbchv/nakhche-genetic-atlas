import type { GroupSlug } from "@/lib/groups";

export type MarkerMap = Record<string, string>;

export type GeneticSample = {
  id: string;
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

export type GroupResponse = {
  group: GroupSlug;
  timestamp: string;
  sampleSize: number;
  samples: GeneticSample[];
};

export type StatsResponse = {
  group: GroupSlug;
  timestamp: string;
  sampleSize: number;
  haplogroupDistribution: HaplogroupStat[];
};
