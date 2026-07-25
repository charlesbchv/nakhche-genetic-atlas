import { NextResponse } from "next/server";
import { getScrapeRuns } from "@/lib/services/genetics";
import { GROUP_LOOKUP, type GroupSlug } from "@/lib/groups";

type RouteContext = {
  params: {
    group: string;
  };
};

export const dynamic = "force-dynamic";

export const GET = async (_request: Request, { params }: RouteContext) => {
  const slug = params.group.toLowerCase() as GroupSlug;
  if (!(slug in GROUP_LOOKUP)) {
    return NextResponse.json({ error: "Invalid group slug" }, { status: 400 });
  }

  try {
    const runs = await getScrapeRuns(slug);
    return NextResponse.json(runs);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch scrape runs" },
      { status: 500 }
    );
  }
};
