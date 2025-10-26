import { NextResponse } from "next/server";
import { refreshAllGroups, refreshGroupData } from "@/lib/services/genetics";
import { GROUP_LOOKUP, type GroupSlug } from "@/lib/groups";

type RefreshBody = {
  group?: GroupSlug;
  dryRun?: boolean;
};

const validateToken = (request: Request) => {
  const configured = process.env.CRON_ACCESS_TOKEN;
  if (!configured) {
    return true;
  }

  const header = request.headers.get("authorization") ?? "";
  const token = header.replace("Bearer ", "").trim();
  return token === configured;
};

export const POST = async (request: Request) => {
  if (!validateToken(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as RefreshBody;
  const { group, dryRun } = body;

  try {
    if (group) {
      if (!(group in GROUP_LOOKUP)) {
        return NextResponse.json({ error: `Unknown group ${group}` }, { status: 400 });
      }
      const result = await refreshGroupData(group, { dryRun });
      return NextResponse.json({
        ok: true,
        refreshed: [group],
        sampleCount: result.samples.length
      });
    }

    const results = await refreshAllGroups({ dryRun });
    return NextResponse.json({
      ok: true,
      refreshed: results.map((result) => result.group),
      totalSampleCount: results.reduce((acc, item) => acc + item.samples.length, 0)
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
};
