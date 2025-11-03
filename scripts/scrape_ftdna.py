#!/usr/bin/env python3
import csv
import io
import json
import re
import sys
from datetime import datetime, timezone
from typing import Dict, List, Optional
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse
from urllib.request import Request, urlopen

MARKER_PREFIXES = ("DYS", "Y-", "Y", "DY")


def build_download_url(source_url: str) -> str:
    parsed = urlparse(source_url)
    query = parse_qs(parsed.query, keep_blank_values=True)
    query["iframe"] = ["yresults"]
    query["download"] = ["csv"]
    new_query = urlencode(query, doseq=True)
    return urlunparse(parsed._replace(query=new_query))


def fetch_csv(url: str, referer: str) -> str:
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (compatible; NakhGeneticAtlasBot/1.0; +https://nakh-genetic-atlas.example)"
        ),
        "Referer": referer,
        "Accept": "text/csv,application/csv;q=0.9,*/*;q=0.7",
        "Accept-Language": "en-US,en;q=0.8"
    }
    request = Request(url, headers=headers)
    with urlopen(request, timeout=45) as response:
        charset = response.headers.get_content_charset("utf-8")
        data = response.read()
        return data.decode(charset, errors="replace")


def is_marker_column(column: str) -> bool:
    upper = column.upper()
    return column and any(upper.startswith(prefix) for prefix in MARKER_PREFIXES) and any(
        char.isdigit() for char in upper
    )


def normalize(value: str) -> str:
    return value.strip()


def extract_haplogroup_root(haplogroup: str) -> Optional[str]:
    token = haplogroup.replace(" ", "").upper()
    match = re.match(r"([A-Z]+)(\d+)?", token)
    if not match:
        return None
    prefix, digits = match.groups()
    return f"{prefix}{digits or ''}"


def parse_samples(csv_text: str) -> List[Dict]:
    samples: List[Dict] = []
    reader = csv.DictReader(io.StringIO(csv_text))
    for idx, row in enumerate(reader, start=1):
        haplogroup = (
            row.get("Y-DNA Haplogroup")
            or row.get("Predicted Haplogroup")
            or row.get("Confirmed Haplogroup")
            or row.get("Haplogroup")
            or ""
        ).strip()

        if not haplogroup:
            continue
        haplogroup_root = extract_haplogroup_root(haplogroup)

        project_code = (
            row.get("Kit Number")
            or row.get("Member")
            or row.get("Y-DNA")
            or row.get("ID")
            or f"AUTO-{idx}"
        )

        participant = (
            row.get("Name")
            or row.get("Participant Name")
            or row.get("Surname, Name")
            or row.get("Participant")
            or row.get("Surname")
            or None
        )

        paternal_ancestor = (
            row.get("Paternal Ancestor Name")
            or row.get("Most Distant Ancestor")
            or None
        )

        region = (
            row.get("Country")
            or row.get("Location")
            or row.get("Origin")
            or None
        )

        markers: Dict[str, str] = {}
        for column, value in row.items():
            if not column:
                continue
            if is_marker_column(column):
                markers[column.replace(" ", "")] = normalize(value or "")

        samples.append(
            {
                "projectCode": normalize(project_code or ""),
                "haplogroup": haplogroup,
                "haplogroupRoot": haplogroup_root,
                "participant": normalize(participant) if participant else None,
                "paternalAncestor": normalize(paternal_ancestor) if paternal_ancestor else None,
                "region": normalize(region) if region else None,
                "markers": markers,
            }
        )

    return samples


def main() -> int:
    if len(sys.argv) < 3:
        sys.stderr.write("Usage: scrape_ftdna.py <group-slug> <source-url>\n")
        return 1

    group_slug = sys.argv[1]
    source_url = sys.argv[2]

    try:
        download_url = build_download_url(source_url)
        csv_data = fetch_csv(download_url, source_url)
        samples = parse_samples(csv_data)
    except (HTTPError, URLError) as error:
        sys.stderr.write(f"Network error: {error}\n")
        return 2
    except Exception as error:  # noqa: BLE001
        sys.stderr.write(f"Unexpected error: {error}\n")
        return 3

    payload = {
        "group": group_slug,
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "samples": samples,
    }

    sys.stdout.write(json.dumps(payload))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
