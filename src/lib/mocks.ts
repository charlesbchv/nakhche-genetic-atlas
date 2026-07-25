import type { ScrapeResult } from "./scraper";
import type { GroupSlug } from "./groups";
import { extractHaplogroupRoot } from "./haplogroup";

type MockSample = {
  projectCode: string;
  haplogroup: string;
  participant?: string | null;
  haplogroupRoot?: string | null;
  region?: string | null;
  markers: Record<string, string>;
};

const MOCK_TIMESTAMP = new Date("2025-10-26T04:00:00Z");

const MOCK_SAMPLES: Record<GroupSlug, MockSample[]> = {
  nakhche: [],
  chechen: [
    {
      projectCode: "CH-1023",
      haplogroup: "J2a-M67",
      haplogroupRoot: "J2",
      participant: "Akhmad",
      region: "Chechen Republic",
      markers: {
        DYS393: "13",
        DYS390: "24",
        DYS19: "15",
        DYS385a: "14"
      }
    },
    {
      projectCode: "CH-1041",
      haplogroup: "G2a-L156",
      haplogroupRoot: "G2",
      participant: null,
      region: "Dagestan",
      markers: {
        DYS393: "12",
        DYS390: "23",
        DYS19: "14",
        DYS385a: "12"
      }
    }
  ],
  ingush: [
    {
      projectCode: "IN-2201",
      haplogroup: "J2a-M67",
      haplogroupRoot: "J2",
      participant: "Bekhan",
      region: "Ingushetia",
      markers: {
        DYS393: "13",
        DYS390: "24",
        DYS19: "15"
      }
    },
    {
      projectCode: "IN-2202",
      haplogroup: "R1a-Z93",
      haplogroupRoot: "R1",
      participant: "Yusup",
      region: "Ingushetia",
      markers: {
        DYS393: "12",
        DYS390: "25",
        DYS19: "16"
      }
    },
    {
      projectCode: "IN-2203",
      haplogroup: "E1b1b-M35",
      haplogroupRoot: "E1",
      participant: null,
      region: "Tbilisi",
      markers: {
        DYS393: "13",
        DYS390: "22",
        DYS19: "14"
      }
    }
  ],
  tushin: [
    {
      projectCode: "TU-3001",
      haplogroup: "J2a-M67",
      haplogroupRoot: "J2",
      participant: "Vakhtang",
      region: "Tusheti",
      markers: {
        DYS393: "13",
        DYS390: "24",
        DYS19: "15"
      }
    }
  ],
  khevsur: [
    {
      projectCode: "KH-4001",
      haplogroup: "J2a-M67",
      haplogroupRoot: "J2",
      participant: "Gela",
      region: "Khevsureti",
      markers: {
        DYS393: "13",
        DYS390: "24",
        DYS19: "15"
      }
    },
    {
      projectCode: "KH-4002",
      haplogroup: "G2a-L156",
      haplogroupRoot: "G2",
      participant: "Torgva",
      region: "Shatili",
      markers: {
        DYS393: "12",
        DYS390: "23",
        DYS19: "14"
      }
    }
  ]
};

export const mockScrape = (group: GroupSlug): ScrapeResult => {
  const samples =
    group === "nakhche"
      ? [
          ...MOCK_SAMPLES.chechen,
          ...MOCK_SAMPLES.ingush,
          ...MOCK_SAMPLES.tushin,
          ...MOCK_SAMPLES.khevsur
        ]
      : MOCK_SAMPLES[group] ?? [];

  return {
    group,
    samples: samples.map((sample) => ({
      ...sample,
      haplogroupRoot: sample.haplogroupRoot ?? extractHaplogroupRoot(sample.haplogroup)
    })),
    fetchedAt: MOCK_TIMESTAMP,
    status: "OK"
  };
};

export type { MockSample };
