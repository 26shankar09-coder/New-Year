import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type {
  CapsuleRepository,
  CollectionRecord,
  CreateCollectionInput,
  CreateMessageInput,
  MessageRecord,
  RateLimitResult,
} from "./types";
import { DuplicateMessageError, SlugCollisionError } from "./types";

interface SqliteDb {
  exec(sql: string): void;
  prepare(sql: string): {
    run(...params: unknown[]): { changes: number };
    get(...params: unknown[]): Record<string, unknown> | undefined;
    all(...params: unknown[]): Record<string, unknown>[];
  };
}

let cachedDb: SqliteDb | null = null;
let cachedDbPath: string | null = null;

function getDb(): SqliteDb {
  const dbPath =
    process.env.SQLITE_DB_PATH ||
    path.join(process.cwd(), "data", "timecapsule.db");

  if (cachedDb && cachedDbPath === dbPath) {
    return cachedDb;
  }

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const req = createRequire(import.meta.url);
  const { DatabaseSync } = req("node:sqlite") as {
    DatabaseSync: new (filename: string) => SqliteDb;
  };

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      recipient_name TEXT NOT NULL,
      public_slug TEXT NOT NULL UNIQUE,
      owner_token_hash TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      unlock_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
      sender_name TEXT NOT NULL,
      is_anonymous INTEGER NOT NULL DEFAULT 0,
      message_title TEXT,
      message_content TEXT NOT NULL,
      word_count INTEGER NOT NULL,
      submission_fingerprint TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL DEFAULT 1,
      reset_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_collections_slug ON collections(public_slug);
    CREATE INDEX IF NOT EXISTS idx_collections_token ON collections(owner_token_hash);
    CREATE INDEX IF NOT EXISTS idx_messages_collection ON messages(collection_id, created_at ASC);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_dedup ON messages(collection_id, submission_fingerprint);
  `);

  cachedDb = db;
  cachedDbPath = dbPath;
  return db;
}

function mapCollection(row: Record<string, unknown>): CollectionRecord {
  return {
    id: String(row.id),
    recipientName: String(row.recipient_name),
    publicSlug: String(row.public_slug),
    createdAt: String(row.created_at),
    unlockAt: String(row.unlock_at),
  };
}

function mapMessage(row: Record<string, unknown>): MessageRecord {
  return {
    id: String(row.id),
    collectionId: String(row.collection_id),
    senderName: String(row.sender_name),
    isAnonymous: Boolean(row.is_anonymous),
    messageTitle: row.message_title ? String(row.message_title) : null,
    messageContent: String(row.message_content),
    wordCount: Number(row.word_count),
    createdAt: String(row.created_at),
  };
}

export class SqliteRepository implements CapsuleRepository {
  readonly backendName = "sqlite" as const;

  async createCollection(input: CreateCollectionInput): Promise<CollectionRecord> {
    const db = getDb();
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    try {
      db.prepare(
        `INSERT INTO collections (id, recipient_name, public_slug, owner_token_hash, created_at, unlock_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        input.recipientName,
        input.publicSlug,
        input.ownerTokenHash,
        createdAt,
        input.unlockAt
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("UNIQUE") && msg.includes("public_slug")) {
        throw new SlugCollisionError();
      }
      throw err;
    }

    return {
      id,
      recipientName: input.recipientName,
      publicSlug: input.publicSlug,
      createdAt,
      unlockAt: input.unlockAt,
    };
  }

  async getCollectionBySlug(slug: string): Promise<CollectionRecord | null> {
    const db = getDb();
    const row = db
      .prepare(
        `SELECT id, recipient_name, public_slug, created_at, unlock_at
         FROM collections
         WHERE public_slug = ?`
      )
      .get(slug);

    return row ? mapCollection(row) : null;
  }

  async getCollectionByOwnerTokenHash(
    tokenHash: string
  ): Promise<CollectionRecord | null> {
    const db = getDb();
    const row = db
      .prepare(
        `SELECT id, recipient_name, public_slug, created_at, unlock_at
         FROM collections
         WHERE owner_token_hash = ?`
      )
      .get(tokenHash);

    return row ? mapCollection(row) : null;
  }

  async deleteCollectionByOwnerTokenHash(tokenHash: string): Promise<boolean> {
    const db = getDb();
    const result = db
      .prepare(`DELETE FROM collections WHERE owner_token_hash = ?`)
      .run(tokenHash);
    return result.changes > 0;
  }

  async createMessage(
    input: CreateMessageInput
  ): Promise<{ id: string; createdAt: string }> {
    const db = getDb();
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    try {
      db.prepare(
        `INSERT INTO messages (
           id, collection_id, sender_name, is_anonymous,
           message_title, message_content, word_count,
           submission_fingerprint, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        input.collectionId,
        input.senderName,
        input.isAnonymous ? 1 : 0,
        input.messageTitle,
        input.messageContent,
        input.wordCount,
        input.submissionFingerprint,
        createdAt
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("UNIQUE")) {
        throw new DuplicateMessageError();
      }
      throw err;
    }

    return { id, createdAt };
  }

  async getMessageCount(collectionId: string): Promise<number> {
    const db = getDb();
    const row = db
      .prepare(`SELECT COUNT(*) AS cnt FROM messages WHERE collection_id = ?`)
      .get(collectionId);
    return row ? Number(row.cnt) : 0;
  }

  async getMessagesByCollectionId(collectionId: string): Promise<MessageRecord[]> {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT id, collection_id, sender_name, is_anonymous, message_title, message_content, word_count, created_at
         FROM messages
         WHERE collection_id = ?
         ORDER BY created_at ASC`
      )
      .all(collectionId);

    return rows.map(mapMessage);
  }

  async consumeRateLimit(
    key: string,
    limit: number,
    windowSeconds: number,
    nowMs: number
  ): Promise<RateLimitResult> {
    const db = getDb();
    const windowMs = windowSeconds * 1000;
    const existing = db
      .prepare(`SELECT count, reset_at FROM rate_limits WHERE key = ?`)
      .get(key);

    if (!existing || Number(existing.reset_at) <= nowMs) {
      const resetAt = nowMs + windowMs;
      db.prepare(
        `INSERT INTO rate_limits (key, count, reset_at)
         VALUES (?, 1, ?)
         ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at`
      ).run(key, resetAt);
      return {
        allowed: true,
        remaining: Math.max(0, limit - 1),
        retryAfterSeconds: windowSeconds,
      };
    }

    const currentCount = Number(existing.count);
    const resetAt = Number(existing.reset_at);
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - nowMs) / 1000));

    if (currentCount >= limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    const nextCount = currentCount + 1;
    db.prepare(`UPDATE rate_limits SET count = ? WHERE key = ?`).run(
      nextCount,
      key
    );

    return {
      allowed: true,
      remaining: Math.max(0, limit - nextCount),
      retryAfterSeconds,
    };
  }
}
