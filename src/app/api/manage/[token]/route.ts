import { NextRequest, NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { getClientIpHash, hashToken } from "@/lib/security";
import { getServerNowMs, getUnlockMeta } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    if (!token || token.length < 20) {
      return NextResponse.json(
        { error: "Invalid management link." },
        { status: 404, headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const repo = getRepository();
    const ipHash = getClientIpHash(req.headers);
    const rate = await repo.consumeRateLimit(
      `manage-get:${ipHash}`,
      90,
      60,
      getServerNowMs()
    );
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down." },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
            "Cache-Control": "no-store, private",
          },
        }
      );
    }

    const tokenHash = hashToken(token);
    const collection = await repo.getCollectionByOwnerTokenHash(tokenHash);

    if (!collection) {
      return NextResponse.json(
        { error: "Private capsule dashboard not found." },
        { status: 404, headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const unlockMeta = getUnlockMeta();
    const messageCount = await repo.getMessageCount(collection.id);

    // Owner ALSO cannot read messages before midnight!
    const messages = unlockMeta.isUnlocked
      ? await repo.getMessagesByCollectionId(collection.id)
      : [];

    return NextResponse.json(
      {
        collection,
        messageCount,
        messages,
        ...unlockMeta,
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (err) {
    console.error("GET /api/manage/[token] error:", err);
    return NextResponse.json(
      { error: "Unable to load your capsule dashboard." },
      { status: 500, headers: { "Cache-Control": "no-store, private" } }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    if (!token || token.length < 20) {
      return NextResponse.json(
        { error: "Invalid management link." },
        { status: 404, headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const repo = getRepository();
    const ipHash = getClientIpHash(req.headers);
    const rate = await repo.consumeRateLimit(
      `manage-del:${ipHash}`,
      15,
      600,
      getServerNowMs()
    );
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many delete attempts. Please wait a moment." },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
            "Cache-Control": "no-store, private",
          },
        }
      );
    }

    const tokenHash = hashToken(token);
    const deleted = await repo.deleteCollectionByOwnerTokenHash(tokenHash);

    if (!deleted) {
      return NextResponse.json(
        { error: "Time capsule not found or already deleted." },
        { status: 404, headers: { "Cache-Control": "no-store, private" } }
      );
    }

    return NextResponse.json(
      { deleted: true },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (err) {
    console.error("DELETE /api/manage/[token] error:", err);
    return NextResponse.json(
      { error: "Unable to delete this time capsule right now." },
      { status: 500, headers: { "Cache-Control": "no-store, private" } }
    );
  }
}
