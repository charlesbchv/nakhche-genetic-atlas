import { NextResponse } from "next/server";
import { getGroupStats } from "@/lib/services/genetics";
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
    return NextResponse.json({ error: `Unsupported group ${params.group}` }, { status: 404 });
  }

  const stats = await getGroupStats(slug);
  return NextResponse.json(stats);
};

