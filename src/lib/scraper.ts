import { load } from "cheerio";
import { spawn } from "node:child_process";
import path from "node:path";
import { GROUP_LOOKUP, type GroupDefinition, type GroupSlug } from "./groups";
import { mockScrape } from "./mocks";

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
};

const MAX_PAGES = 25;
const PYTHON_TIMEOUT_MS = 60_000;

const normalizeText = (value: string | undefined | null) =>
  value?.replace(/\s+/g, " ").trim() ?? "";

const isMarkerColumn = (label: string) =>
  /^([DY][A-Z0-9-]+|Y[-\s]?\d+)/i.test(label) || /\d+/.test(label);

const extractHaplogroupRoot = (value: string) => {
  const cleaned = value.replace(/\s+/g, "").toUpperCase();
  const match = cleaned.match(/^([A-Z]+)(\d+)?/);
  if (!match) {
    return null;
  }
  const [, letters, digits] = match;
  return `${letters}${digits ?? ""}`;
};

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
    const haplogroupRoot = extractHaplogroupRoot(haplogroup);

    const region =
      rowData["Country"] ||
      rowData["Location"] ||
      rowData["Origin"] ||
      undefined;

    const paternalAncestor =
      rowData["Paternal Ancestor Name"] || rowData["Most Distant Ancestor"] || undefined;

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
      haplogroupRoot,
      participant: participant || null,
      paternalAncestor: paternalAncestor || null,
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

const runPythonScraper = async (group: GroupSlug, definition: GroupDefinition) => {
  const scriptPath = path.join(process.cwd(), "scripts", "scrape_ftdna.py");
  return await new Promise<ScrapeResult | null>((resolve, reject) => {
    const child = spawn("python3", [scriptPath, group, definition.sourceUrl], {
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
      timeout: PYTHON_TIMEOUT_MS
    });

    let stdout = "";
    let stderr = "";

    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });

    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });

    child.on("close", (code, signal) => {
      if (code === 0) {
        try {
          const parsed = JSON.parse(stdout.trim()) as { samples?: unknown[]; fetchedAt?: string };
          const sanitizedSamples = Array.isArray(parsed.samples)
            ? parsed.samples
                .map((raw, index) => {
                  const sample = raw as Partial<ScrapedSample> & {
                    markers?: Record<string, string>;
                  };
                  const haplogroup = String(sample.haplogroup ?? "").trim();
                  if (!haplogroup) {
                    return null;
                  }
                  return {
                    projectCode: String(
                      sample.projectCode ?? `${group.toUpperCase()}-${index + 1}`
                    ),
                    haplogroup,
                    haplogroupRoot:
                      sample.haplogroupRoot !== undefined && sample.haplogroupRoot !== null
                        ? String(sample.haplogroupRoot)
                        : extractHaplogroupRoot(haplogroup),
                    participant:
                      sample.participant !== undefined && sample.participant !== null
                        ? String(sample.participant)
                        : null,
                    paternalAncestor:
                      sample.paternalAncestor !== undefined && sample.paternalAncestor !== null
                        ? String(sample.paternalAncestor)
                        : null,
                    region:
                      sample.region !== undefined && sample.region !== null
                        ? String(sample.region)
                        : null,
                    markers:
                      typeof sample.markers === "object" && sample.markers !== null
                        ? sample.markers
                        : {}
                  };
                })
                .filter(Boolean) as ScrapedSample[]
            : [];

          resolve({
            group,
            samples: sanitizedSamples,
            fetchedAt: parsed.fetchedAt ? new Date(parsed.fetchedAt) : new Date()
          });
        } catch (error) {
          reject(error);
        }
        return;
      }

      if (signal === "SIGTERM" || signal === "SIGKILL") {
        reject(new Error(`[scraper] Python scraper timed out for ${group}`));
        return;
      }

      const message = stderr || `[scraper] Python scraper exited with code ${code}`;
      reject(new Error(message));
    });
  }).catch((error) => {
    console.error(`[scraper] Python scraper failed for ${group}`, error);
    return null;
  });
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

  const pythonResult = await runPythonScraper(group, definition);
  if (pythonResult && pythonResult.samples.length > 0) {
    console.log(
      `[scraper] python scraper loaded ${pythonResult.samples.length} rows for ${group}`
    );
    return pythonResult;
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
      if (process.env.USE_MOCK_DATA === "true") {
        console.warn(`[scraper] fetch failed, returning mock data for ${group}`, error);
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
