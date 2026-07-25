import { NextResponse } from "next/server";
import { importGroupData } from "@/lib/services/genetics";
import { csvToSamples, jsonToSamples } from "@/lib/import";
import { GROUP_LOOKUP, type GroupSlug } from "@/lib/groups";

export const dynamic = "force-dynamic";

const validateToken = (request: Request) => {
  const configured = process.env.CRON_ACCESS_TOKEN;
  if (!configured) {
    return true;
  }
  const header = request.headers.get("authorization") ?? "";
  return header.replace("Bearer ", "").trim() === configured;
};

type ImportBody = {
  group?: string;
  format?: "csv" | "json";
  content?: string;
};

export const POST = async (request: Request) => {
  if (!validateToken(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as ImportBody | null;
  if (!body?.group || !body.content) {
    return NextResponse.json(
      { error: "Request must include 'group' and 'content'." },
      { status: 400 }
    );
  }

  const group = body.group.toLowerCase();
  if (!(group in GROUP_LOOKUP)) {
    return NextResponse.json({ error: `Unknown group ${body.group}` }, { status: 400 });
  }

  try {
    const format =
      body.format ?? (body.content.trim().startsWith("[") || body.content.trim().startsWith("{")
        ? "json"
        : "csv");

    const samples =
      format === "json" ? jsonToSamples(JSON.parse(body.content)) : csvToSamples(body.content);

    if (samples.length === 0) {
      return NextResponse.json(
        { error: "No valid samples found. Expected a Y-DNA results export with a Haplogroup column." },
        { status: 422 }
      );
    }

    const result = await importGroupData(group as GroupSlug, samples);
    return NextResponse.json({ ok: true, group: result.group, count: result.count });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Import failed" },
      { status: 400 }
    );
  }
};
