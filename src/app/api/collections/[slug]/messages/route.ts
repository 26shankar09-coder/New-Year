import { NextRequest, NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { DuplicateMessageError } from "@/lib/db/types";
import { createSubmissionFingerprint, getClientIpHash } from "@/lib/security";
import { getServerNowMs, getUnlockMeta } from "@/lib/time";
import {
  countWords,
  createMessageSchema,
  SLUG_REGEX,
} from "@/lib/validation";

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

    const unlockMeta = getUnlockMeta();

    // CRITICAL PRIVACY GATE:
    // Strictly refuse to query or return messages before January 1, 2027 00:00:00 IST.
    if (!unlockMeta.isUnlocked) {
      const messageCount = await repo.getMessageCount(collection.id);
      return NextResponse.json(
        {
          error:
            "These messages are sealed until midnight on January 1, 2027 (IST).",
          messageCount,
          ...unlockMeta,
        },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const messages = await repo.getMessagesByCollectionId(collection.id);
    return NextResponse.json(
      {
        collection,
        messageCount: messages.length,
        messages,
        ...unlockMeta,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/collections/[slug]/messages error:", err);
    return NextResponse.json(
      { error: "Unable to load messages right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(
  req: NextRequest,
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
    const nowMs = getServerNowMs();
    const ipHash = getClientIpHash(req.headers);

    const globalRate = await repo.consumeRateLimit(
      `msg-global:${ipHash}`,
      30,
      600,
      nowMs
    );
    if (!globalRate.allowed) {
      return NextResponse.json(
        {
          error:
            "You're sending messages too quickly. Please pause for a moment before trying again.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(globalRate.retryAfterSeconds),
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const collection = await repo.getCollectionBySlug(normalizedSlug);
    if (!collection) {
      return NextResponse.json(
        { error: "Time capsule not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    const perCapsuleRate = await repo.consumeRateLimit(
      `msg-capsule:${collection.id}:${ipHash}`,
      10,
      600,
      nowMs
    );
    if (!perCapsuleRate.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many submissions to this capsule from your connection. Please wait a few minutes.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(perCapsuleRate.retryAfterSeconds),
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
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const parsed = createMessageSchema.safeParse(body);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message || "Please check your message fields.";
      return NextResponse.json(
        { error: firstError },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json(
        { error: "Invalid submission." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const finalSenderName = parsed.data.isAnonymous
      ? "Anonymous"
      : parsed.data.senderName;

    const finalTitle =
      parsed.data.messageTitle.length > 0 ? parsed.data.messageTitle : null;

    const wordCount = countWords(parsed.data.messageContent);
    const fingerprint = createSubmissionFingerprint(
      collection.id,
      finalSenderName,
      parsed.data.messageContent,
      parsed.data.idempotencyKey
    );

    const created = await repo.createMessage({
      collectionId: collection.id,
      senderName: finalSenderName,
      isAnonymous: parsed.data.isAnonymous,
      messageTitle: finalTitle,
      messageContent: parsed.data.messageContent,
      wordCount,
      submissionFingerprint: fingerprint,
    });

    const messageCount = await repo.getMessageCount(collection.id);

    return NextResponse.json(
      {
        ok: true,
        id: created.id,
        createdAt: created.createdAt,
        messageCount,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof DuplicateMessageError) {
      return NextResponse.json(
        { error: err.message },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }

    console.error("POST /api/collections/[slug]/messages error:", err);
    return NextResponse.json(
      { error: "Could not save your message. Please try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
