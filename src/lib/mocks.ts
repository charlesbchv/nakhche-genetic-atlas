import type { ScrapeResult } from "./scraper";
import type { GroupSlug } from "./groups";

type MockSample = {
  projectCode: string;
  haplogroup: string;
  participant?: string | null;
  region?: string | null;
  markers: Record<string, string>;
};

const MOCK_TIMESTAMP = new Date("2025-10-26T04:00:00Z");

const MOCK_SAMPLES: Record<GroupSlug, MockSample[]> = {
  chechen: [
    {
      projectCode: "CH-1023",
      haplogroup: "J2a-M67",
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
      participant: "Vakhtang",
      region: "Tusheti",
      markers: {
        DYS393: "13",
        DYS390: "24",
        DYS19: "15"
      }
    }
  ]
};

export const mockScrape = (group: GroupSlug): ScrapeResult => ({
  group,
  samples: MOCK_SAMPLES[group] ?? [],
  fetchedAt: MOCK_TIMESTAMP
});

export type { MockSample };
