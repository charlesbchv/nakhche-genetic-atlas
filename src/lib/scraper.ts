import { load } from "cheerio";
import { GROUP_LOOKUP, type GroupDefinition, type GroupSlug } from "./groups";
import { mockScrape } from "./mocks";

type ScrapedSample = {
  projectCode: string;
  haplogroup: string;
  participant?: string | null;
  region?: string | null;
  markers: Record<string, string>;
};

type ScrapeResult = {
  group: GroupSlug;
  samples: ScrapedSample[];
  fetchedAt: Date;
};

const MAX_PAGES = 25;

const normalizeText = (value: string | undefined | null) =>
  value?.replace(/\s+/g, " ").trim() ?? "";

const isMarkerColumn = (label: string) =>
  /^([DY][A-Z0-9-]+|Y[-\s]?\d+)/i.test(label) || /\d+/.test(label);

const parseTable = (html: string, group: GroupDefinition): ScrapedSample[] => {
  const $ = load(html);
  // Assume the primary data table is the first with header row
  const table = $("table")
    .filter((_, el) => $(el).find("thead th").length > 0 || $(el).find("tr th").length > 0)
    .first();

  if (!table || table.length === 0) {
    return [];
  }

  const headerCells =
    table
      .find("thead th")
      .map((_, el) => normalizeText($(el).text()))
      .get() ||
    table
      .find("tr")
      .first()
      .find("th")
      .map((_, el) => normalizeText($(el).text()))
      .get();

  const samples: ScrapedSample[] = [];

  table.find("tbody tr").each((_, row) => {
    const cells = $(row)
      .find("td")
      .map((__, el) => normalizeText($(el).text()))
      .get();

    if (cells.length === 0) {
      return;
    }

    const rowData: Record<string, string> = {};
    headerCells.forEach((header, index) => {
      rowData[header || `col_${index}`] = cells[index] ?? "";
    });

    const participant =
      rowData["Name"] ||
      rowData["Participant Name"] ||
      rowData["Surname"] ||
      rowData["Surname, Name"] ||
      rowData["Participant"] ||
      undefined;

    const haplogroup =
      rowData["Haplogroup"] ||
      rowData["Y-DNA Haplogroup"] ||
      rowData["Predicted Haplogroup"] ||
      rowData["Confirmed Haplogroup"] ||
      "";

    if (!haplogroup) {
      return;
    }

    const region =
      rowData["Country"] ||
      rowData["Location"] ||
      rowData["Most Distant Ancestor"] ||
      rowData["Origin"] ||
      undefined;

    const markers: Record<string, string> = {};

    headerCells.forEach((header, index) => {
      if (!header) {
        return;
      }

      if (isMarkerColumn(header)) {
        markers[header.replace(/\s+/g, "")] = cells[index] ?? "";
      }
    });

    const projectCode =
      rowData["Kit Number"] ||
      rowData["Y-DNA"] ||
      rowData["Member"] ||
      rowData["ID"] ||
      `${group.slug.toUpperCase()}-${samples.length + 1}`;

    samples.push({
      projectCode,
      haplogroup,
      participant: participant || null,
      region: region || null,
      markers
    });
  });

  return samples;
};

const buildPagedUrl = (group: GroupDefinition, page: number) => {
  const url = new URL(group.sourceUrl);
  if (page > 1) {
    url.searchParams.set("page", page.toString());
  }
  return url.toString();
};

export const scrapeGroup = async (group: GroupSlug): Promise<ScrapeResult> => {
  const definition = GROUP_LOOKUP[group];
  if (!definition) {
    throw new Error(`Unknown group ${group}`);
  }

  if (process.env.USE_MOCK_DATA === "true") {
    console.log(`[scraper] USE_MOCK_DATA enabled, returning mocks for ${group}`);
    const mock = mockScrape(group);
    return {
      ...mock,
      fetchedAt: new Date()
    };
  }

  const samples: ScrapedSample[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const url = buildPagedUrl(definition, page);
    let html: string;
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; NakhGeneticAtlasBot/1.0; +https://nakh-genetic-atlas.example)"
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch ${url}: ${response.statusText}`);
      }
      html = await response.text();
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[scraper] falling back to mock data for ${group}:`, error);
        const mock = mockScrape(group);
        return {
          ...mock,
          fetchedAt: new Date()
        };
      }
      throw error;
    }

    const pageSamples = parseTable(html, definition);
    console.log(
      `[scraper] parsed ${definition.slug} page ${page}: ${pageSamples.length} rows`
    );

    if (pageSamples.length === 0) {
      break;
    }

    samples.push(...pageSamples);

    // Detect pagination controls
    const $ = load(html);
    const nextDisabled =
      $(".pagination .next.disabled").length > 0 ||
      $(".pagination li.disabled:contains('Next')").length > 0;

    if (nextDisabled) {
      break;
    }

    // If we cannot detect next button but the last page delivered fewer than expected rows, stop
    if (pageSamples.length < 5) {
      break;
    }
  }

  return {
    group,
    samples,
    fetchedAt: new Date()
  };
};

export type { ScrapedSample, ScrapeResult };
