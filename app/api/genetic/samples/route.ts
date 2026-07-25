import { NextResponse } from "next/server";
import { createSample, updateSample, deleteSample } from "@/lib/services/genetics";
import { GROUP_LOOKUP, type GroupSlug } from "@/lib/groups";

export const dynamic = "force-dynamic";

export const POST = async (request: Request) => {
  try {
    const body = await request.json();
    const { group, ...data } = body;
    if (!group || !(group in GROUP_LOOKUP)) {
      return NextResponse.json({ error: "Invalid group slug" }, { status: 400 });
    }
    const sample = await createSample(group as GroupSlug, data);
    return NextResponse.json({ success: true, sample });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create sample" },
      { status: 500 }
    );
  }
};

export const PATCH = async (request: Request) => {
  try {
    const body = await request.json();
    const { id, ...data } = body;
    if (!id) {
      return NextResponse.json({ error: "Sample ID is required" }, { status: 400 });
    }
    const sample = await updateSample(Number(id), data);
    return NextResponse.json({ success: true, sample });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update sample" },
      { status: 500 }
    );
  }
};

export const DELETE = async (request: Request) => {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Sample ID is required" }, { status: 400 });
    }
    await deleteSample(Number(id));
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete sample" },
      { status: 500 }
    );
  }
};
