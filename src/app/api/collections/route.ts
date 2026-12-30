import { NextRequest, NextResponse } from "next/server";
import { UNLOCK_TIMESTAMP_ISO } from "@/lib/constants";
import { getRepository } from "@/lib/db";
import { SlugCollisionError } from "@/lib/db/types";
import {
  generateOwnerToken,
  generatePublicSlug,
  getClientIpHash,
  hashToken,
} from "@/lib/security";
import { getServerNowMs, getUnlockMeta } from "@/lib/time";
import { createCollectionSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const repo = getRepository();
    const ipHash = getClientIpHash(req.headers);
    const rate = await repo.consumeRateLimit(
      `create-collection:${ipHash}`,
      20,
      3600,
      getServerNowMs()
    );

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many capsules created from your connection. Please wait a little while before creating another.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
            "Cache-Control": "no-store",
          },
        }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const parsed = createCollectionSchema.safeParse(body);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message || "Please check the name you entered.";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json(
        { error: "Invalid submission." },
        { status: 400 }
      );
    }

    const ownerToken = generateOwnerToken();
    const ownerTokenHash = hashToken(ownerToken);

    let created = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const publicSlug = generatePublicSlug(parsed.data.recipientName);
      try {
        created = await repo.createCollection({
          recipientName: parsed.data.recipientName,
          publicSlug,
          ownerTokenHash,
          unlockAt: UNLOCK_TIMESTAMP_ISO,
        });
        break;
      } catch (err) {
        if (err instanceof SlugCollisionError && attempt < 4) {
          continue;
        }
        throw err;
      }
    }

    if (!created) {
      return NextResponse.json(
        { error: "Unable to allocate a unique capsule link. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        collection: created,
        publicPath: `/a/${created.publicSlug}`,
        managePath: `/manage/${ownerToken}`,
        ownerToken,
        ...getUnlockMeta(),
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (err) {
    console.error("POST /api/collections error:", err);
    return NextResponse.json(
      { error: "Something went wrong creating your time capsule." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
