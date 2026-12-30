import crypto from "node:crypto";

const PEPPER =
  process.env.TOKEN_PEPPER || "ny2027-timecapsule-default-dev-pepper";

const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function randomSlugSuffix(length = 6): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  }
  return out;
}

/**
 * Creates a personal yet non-guessable URL slug, e.g. "ayushi-k7m3x9".
 */
export function generatePublicSlug(recipientName: string): string {
  const normalized = recipientName
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);

  const prefix = normalized.length >= 2 ? normalized : "capsule";
  return `${prefix}-${randomSlugSuffix(7)}`;
}

/**
 * Generates a high-entropy 256-bit private owner management token.
 */
export function generateOwnerToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

/**
 * Hashes a sensitive token or IP identifier with HMAC-SHA256.
 */
export function hashToken(token: string): string {
  return crypto.createHmac("sha256", PEPPER).update(token).digest("hex");
}

export function createSubmissionFingerprint(
  collectionId: string,
  senderName: string,
  messageContent: string,
  idempotencyKey?: string
): string {
  // Always deduplicate identical content from the same sender in the same collection
  // regardless of idempotencyKey to stop accidental double-clicks or resubmits.
  const normalizedSender = senderName.trim().toLowerCase();
  const normalizedContent = messageContent.trim().replace(/\s+/g, " ").toLowerCase();
  const payload = `${collectionId}|${normalizedSender}|${normalizedContent}`;
  void idempotencyKey;
  return crypto.createHash("sha256").update(payload).digest("hex");
}

export function getClientIpHash(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  const realIp = headers.get("x-real-ip");
  const ip =
    (forwarded ? forwarded.split(",")[0]?.trim() : null) ||
    realIp?.trim() ||
    "unknown-client";
  return hashToken(`ip:${ip}`);
}
