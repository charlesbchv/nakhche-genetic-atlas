import { load, type CheerioAPI, type Cheerio } from "cheerio";
import type { AnyNode } from "domhandler";
import { GROUP_LOOKUP, type GroupDefinition, type GroupSlug } from "./groups";
import { extractHaplogroupRoot, isMarkerColumn } from "./haplogroup";
import { mockScrape } from "./mocks";

export type ScrapeStatus = "OK" | "PRIVATE" | "EMPTY" | "UNAVAILABLE";

type ScrapedSample = {
  projectCode: string;
  haplogroup: string;
  participant?: string | null;
  paternalAncestor?: string | null;
  haplogroupRoot?: string | null;
  region?: string | null;
  markers: Record<string, string>;
};

type ScrapeResult = {
  group: GroupSlug;
  samples: ScrapedSample[];
  fetchedAt: Date;
  status: ScrapeStatus;
  reason?: string;
};

const REQUEST_TIMEOUT_MS = 30_000;
const USER_AGENT =
  "Mozilla/5.0 (compatible; NakhGeneticAtlasBot/1.0; +https://nakh-genetic-atlas.example)";

// FamilyTreeDNA renders the public Y-results as an HTML table. Rows that are
// aggregate statistics (MIN / MODE / …) rather than participants use these
// labels in the first cell and must be filtered out.
const STAT_LABELS = new Set([
  "MIN",
  "MAX",
  "MODE",
  "MEAN",
  "MEDIAN",
  "AVERAGE",
  "COUNT",
  "STDEV",
  "RANGE"
]);

const normalizeText = (value: string | undefined | null) =>
  value?.replace(/ /g, " ").replace(/\s+/g, " ").trim() ?? "";

const looksLikeKit = (value: string) => /^[A-Z]?\d{3,}$/i.test(value.trim());

const isGatedPrivate = (html: string) =>
  /visible to group members only|members only|pnlHiddenYResults/i.test(html);

const findResultsTable = ($: CheerioAPI): Cheerio<AnyNode> | null => {
  let match: Cheerio<AnyNode> | null = null;
  $("table").each((_, el) => {
    if (match) return;
    const headers = $(el)
      .find("th")
      .map((__, th) => normalizeText($(th).text()))
      .get();
    const hasHaplogroup = headers.some((h) => /haplogroup/i.test(h));
    const hasIdentity = headers.some(
      (h) => /kit number/i.test(h) || isMarkerColumn(h)
    );
    if (hasHaplogroup && hasIdentity) {
      match = $(el);
    }
  });
  return match;
};

export const parseTable = (html: string, group: GroupDefinition): ScrapedSample[] => {
  const $ = load(html);
  const table = findResultsTable($);
  if (!table) {
    return [];
  }

  const headerCells = table
    .find("th")
    .map((_, th) => normalizeText($(th).text()))
    .get();

  const columnIndex = (matcher: RegExp) =>
    headerCells.findIndex((header) => matcher.test(header));

  const kitCol = columnIndex(/kit number/i);
  const nameCol = columnIndex(/^name$|participant|surname/i);
  const ancestorCol = columnIndex(/paternal ancestor|most distant/i);
  const haploCol = columnIndex(/haplogroup/i);
  const regionCol = columnIndex(/country|location|origin/i);

  const markerColumns = headerCells
    .map((header, index) => ({ header, index }))
    .filter(({ header }) => isMarkerColumn(header));

  const samples: ScrapedSample[] = [];

  table.find("tr").each((_, row) => {
    const cells = $(row)
      .find("td")
      .map((__, td) => normalizeText($(td).text()))
      .get();

    if (cells.length === 0) {
      return;
    }

    const at = (index: number) => (index >= 0 ? cells[index] ?? "" : "");
    const firstCellLabel = cells[0]?.toUpperCase() ?? "";
    if (STAT_LABELS.has(firstCellLabel)) {
      return;
    }

    const haplogroup = at(haploCol);
    if (!haplogroup) {
      return;
    }

    const kit = at(kitCol);
    // A real participant row carries a kit id; statistics/summary rows do not.
    if (kitCol >= 0 && kit && !looksLikeKit(kit)) {
      return;
    }

    const markers: Record<string, string> = {};
    markerColumns.forEach(({ header, index }) => {
      const value = cells[index];
      if (value) {
        markers[header.replace(/\s+/g, "")] = value;
      }
    });

    samples.push({
      projectCode: kit || `${group.slug.toUpperCase()}-${samples.length + 1}`,
      haplogroup,
      haplogroupRoot: extractHaplogroupRoot(haplogroup),
      participant: at(nameCol) || null,
      paternalAncestor: at(ancestorCol) || null,
      region: at(regionCol) || null,
      markers
    });
  });

  return samples;
};

const fetchHtml = async (url: string): Promise<string> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,*/*" },
      signal: controller.signal
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    return await response.text();
  } finally {
    clearTimeout(timeout);
  }
};

export const scrapeGroup = async (group: GroupSlug): Promise<ScrapeResult> => {
  const definition = GROUP_LOOKUP[group];
  if (!definition) {
    throw new Error(`Unknown group ${group}`);
  }

  if (process.env.USE_MOCK_DATA === "true") {
    console.log(`[scraper] USE_MOCK_DATA enabled, returning mocks for ${group}`);
    const mock = mockScrape(group);
    return { ...mock, fetchedAt: new Date(), status: "OK" };
  }

  let html: string;
  try {
    html = await fetchHtml(definition.sourceUrl);
  } catch (error) {
    return {
      group,
      samples: [],
      fetchedAt: new Date(),
      status: "UNAVAILABLE",
      reason: error instanceof Error ? error.message : "Source request failed"
    };
  }

  if (isGatedPrivate(html)) {
    return {
      group,
      samples: [],
      fetchedAt: new Date(),
      status: "PRIVATE",
      reason: "The FamilyTreeDNA project restricts results to group members."
    };
  }

  const samples = parseTable(html, definition);
  console.log(`[scraper] ${group}: parsed ${samples.length} participant rows`);

  return {
    group,
    samples,
    fetchedAt: new Date(),
    status: samples.length > 0 ? "OK" : "EMPTY",
    reason: samples.length === 0 ? "No public results table found on the source page." : undefined
  };
};

export type { ScrapedSample, ScrapeResult };
