import { NextResponse } from "next/server";
import { updateGroup } from "@/lib/services/genetics";
import { GROUP_LOOKUP, type GroupSlug } from "@/lib/groups";

type RouteContext = {
  params: {
    group: string;
  };
};

export const dynamic = "force-dynamic";

export const PATCH = async (request: Request, { params }: RouteContext) => {
  const slug = params.group.toLowerCase() as GroupSlug;
  if (!(slug in GROUP_LOOKUP)) {
    return NextResponse.json({ error: "Invalid group slug" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const updated = await updateGroup(slug, body);
    return NextResponse.json({ success: true, group: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update group" },
      { status: 500 }
    );
  }
};
