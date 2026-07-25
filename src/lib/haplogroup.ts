/**
 * Derive the coarse haplogroup root (letter + leading digits) from a full
 * haplogroup label, e.g. "J2a-M67" → "J2", "R-M269" → "R". Shared by the
 * scraper, importer, and service so the derivation never drifts.
 */
export const extractHaplogroupRoot = (value: string): string | null => {
  const cleaned = value.replace(/\s+/g, "").toUpperCase();
  const match = cleaned.match(/^([A-Z]+)(\d+)?/);
  if (!match) {
    return null;
  }
  const [, letters, digits] = match;
  return `${letters}${digits ?? ""}`;
};

export const isMarkerColumn = (label: string): boolean =>
  /^(DYS\d|DYF\d|Y-?GATA|CDY|YCAII|Y\d)/i.test(label);
