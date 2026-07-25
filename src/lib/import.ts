import type { ScrapedSample } from "./scraper";
import { extractHaplogroupRoot, isMarkerColumn } from "./haplogroup";

/**
 * Parse CSV text into rows, honoring quoted fields, escaped quotes ("") and
 * both LF and CRLF line endings. Small and dependency-free — the input is a
 * FamilyTreeDNA member export, not arbitrary streaming data.
 */
export const parseCsvRows = (text: string): string[][] => {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ""));
};

const pick = (record: Record<string, string>, keys: string[]): string | null => {
  for (const key of keys) {
    const value = record[key];
    if (value && value.trim()) {
      return value.trim();
    }
  }
  return null;
};

export const csvToSamples = (text: string): ScrapedSample[] => {
  const rows = parseCsvRows(text);
  if (rows.length < 2) {
    return [];
  }

  const headers = rows[0].map((header) => header.trim());
  const markerHeaders = headers.filter(isMarkerColumn);
  const samples: ScrapedSample[] = [];

  rows.slice(1).forEach((cells) => {
    const record: Record<string, string> = {};
    headers.forEach((header, index) => {
      record[header] = cells[index] ?? "";
    });

    const haplogroup = pick(record, [
      "Y-DNA Haplogroup",
      "Confirmed Haplogroup",
      "Predicted Haplogroup",
      "Haplogroup"
    ]);
    if (!haplogroup) {
      return;
    }

    const markers: Record<string, string> = {};
    markerHeaders.forEach((header) => {
      const value = record[header]?.trim();
      if (value) {
        markers[header.replace(/\s+/g, "")] = value;
      }
    });

    samples.push({
      projectCode:
        pick(record, ["Kit Number", "Member", "Y-DNA", "ID"]) ?? `IMPORT-${samples.length + 1}`,
      haplogroup,
      haplogroupRoot: extractHaplogroupRoot(haplogroup),
      participant: pick(record, ["Name", "Participant Name", "Surname, Name", "Participant"]),
      paternalAncestor: pick(record, ["Paternal Ancestor Name", "Most Distant Ancestor"]),
      region: pick(record, ["Country", "Location", "Origin"]),
      markers
    });
  });

  return samples;
};

type UnknownRecord = Record<string, unknown>;

const asString = (value: unknown): string | null =>
  value === undefined || value === null ? null : String(value).trim() || null;

export const jsonToSamples = (input: unknown): ScrapedSample[] => {
  const list = Array.isArray(input)
    ? input
    : Array.isArray((input as UnknownRecord)?.samples)
      ? ((input as UnknownRecord).samples as unknown[])
      : null;

  if (!list) {
    throw new Error("Expected a JSON array of samples or an object with a 'samples' array.");
  }

  const samples: ScrapedSample[] = [];
  list.forEach((raw, index) => {
    if (typeof raw !== "object" || raw === null) {
      return;
    }
    const record = raw as UnknownRecord;
    const haplogroup = asString(record.haplogroup);
    if (!haplogroup) {
      return;
    }
    const markers =
      typeof record.markers === "object" && record.markers !== null
        ? Object.fromEntries(
            Object.entries(record.markers as UnknownRecord).map(([key, value]) => [
              key,
              String(value ?? "")
            ])
          )
        : {};

    samples.push({
      projectCode: asString(record.projectCode) ?? `IMPORT-${index + 1}`,
      haplogroup,
      haplogroupRoot: asString(record.haplogroupRoot) ?? extractHaplogroupRoot(haplogroup),
      participant: asString(record.participant),
      paternalAncestor: asString(record.paternalAncestor),
      region: asString(record.region),
      markers
    });
  });

  return samples;
};
