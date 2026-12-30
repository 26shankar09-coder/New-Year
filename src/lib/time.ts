import { UNLOCK_TIMESTAMP_ISO, UNLOCK_TIMESTAMP_MS } from "./constants";

/**
 * Returns authoritative server time in epoch milliseconds.
 * In production, always uses real system UTC clock (Date.now()).
 * In non-production local testing, honors TEST_NOW_ISO if provided.
 */
export function getServerNowMs(): number {
  if (process.env.NODE_ENV !== "production" && process.env.TEST_NOW_ISO) {
    const parsed = Date.parse(process.env.TEST_NOW_ISO);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return Date.now();
}

export function getServerNowIso(): string {
  return new Date(getServerNowMs()).toISOString();
}

export function isCapsuleUnlocked(nowMs: number = getServerNowMs()): boolean {
  return nowMs >= UNLOCK_TIMESTAMP_MS;
}

export function getUnlockMeta(nowMs: number = getServerNowMs()) {
  return {
    unlockAt: UNLOCK_TIMESTAMP_ISO,
    unlockAtMs: UNLOCK_TIMESTAMP_MS,
    serverNow: new Date(nowMs).toISOString(),
    serverNowMs: nowMs,
    isUnlocked: nowMs >= UNLOCK_TIMESTAMP_MS,
  };
}
