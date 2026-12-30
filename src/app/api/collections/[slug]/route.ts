import { NextRequest, NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { getUnlockMeta } from "@/lib/time";
import { SLUG_REGEX } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const normalizedSlug = slug.toLowerCase().trim();

    if (!SLUG_REGEX.test(normalizedSlug)) {
      return NextResponse.json(
        { error: "Time capsule not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    const repo = getRepository();
    const collection = await repo.getCollectionBySlug(normalizedSlug);

    if (!collection) {
      return NextResponse.json(
        { error: "Time capsule not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    const messageCount = await repo.getMessageCount(collection.id);
    const unlockMeta = getUnlockMeta();

    // Never return message contents from this endpoint before midnight
    return NextResponse.json(
      {
        collection,
        messageCount,
        ...unlockMeta,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/collections/[slug] error:", err);
    return NextResponse.json(
      { error: "Unable to load this time capsule right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
