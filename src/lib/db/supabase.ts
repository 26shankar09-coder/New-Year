import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  CapsuleRepository,
  CollectionRecord,
  CreateCollectionInput,
  CreateMessageInput,
  MessageRecord,
  RateLimitResult,
} from "./types";
import { DuplicateMessageError, SlugCollisionError } from "./types";

let cachedClient: SupabaseClient | null = null;

function cleanEnvValue(value?: string): string {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "").trim();
}

export function resolveSupabaseConfig(): {
  url: string;
  serviceRoleKey: string;
} {
  let url = cleanEnvValue(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  );
  if (url && !/^https?:\/\//i.test(url) && url.includes(".supabase.co")) {
    url = `https://${url}`;
  }
  const serviceRoleKey = cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);
  return { url, serviceRoleKey };
}

function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const { url, serviceRoleKey } = resolveSupabaseConfig();

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) or SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  cachedClient = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedClient;
}

export class SupabaseRepository implements CapsuleRepository {
  readonly backendName = "supabase" as const;

  async createCollection(input: CreateCollectionInput): Promise<CollectionRecord> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("collections")
      .insert({
        recipient_name: input.recipientName,
        public_slug: input.publicSlug,
        owner_token_hash: input.ownerTokenHash,
        unlock_at: input.unlockAt,
      })
      .select("id, recipient_name, public_slug, created_at, unlock_at")
      .single();

    if (error) {
      if (error.code === "23505" && error.message.includes("public_slug")) {
        throw new SlugCollisionError();
      }
      throw new Error(`Supabase createCollection failed: ${error.message}`);
    }

    return {
      id: data.id,
      recipientName: data.recipient_name,
      publicSlug: data.public_slug,
      createdAt: data.created_at,
      unlockAt: data.unlock_at,
    };
  }

  async getCollectionBySlug(slug: string): Promise<CollectionRecord | null> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("collections")
      .select("id, recipient_name, public_slug, created_at, unlock_at")
      .eq("public_slug", slug)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase getCollectionBySlug failed: ${error.message}`);
    }

    if (!data) return null;
    return {
      id: data.id,
      recipientName: data.recipient_name,
      publicSlug: data.public_slug,
      createdAt: data.created_at,
      unlockAt: data.unlock_at,
    };
  }

  async getCollectionByOwnerTokenHash(
    tokenHash: string
  ): Promise<CollectionRecord | null> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("collections")
      .select("id, recipient_name, public_slug, created_at, unlock_at")
      .eq("owner_token_hash", tokenHash)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Supabase getCollectionByOwnerTokenHash failed: ${error.message}`
      );
    }

    if (!data) return null;
    return {
      id: data.id,
      recipientName: data.recipient_name,
      publicSlug: data.public_slug,
      createdAt: data.created_at,
      unlockAt: data.unlock_at,
    };
  }

  async deleteCollectionByOwnerTokenHash(tokenHash: string): Promise<boolean> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("collections")
      .delete()
      .eq("owner_token_hash", tokenHash)
      .select("id");

    if (error) {
      throw new Error(`Supabase deleteCollection failed: ${error.message}`);
    }

    return Array.isArray(data) && data.length > 0;
  }

  async createMessage(
    input: CreateMessageInput
  ): Promise<{ id: string; createdAt: string }> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("messages")
      .insert({
        collection_id: input.collectionId,
        sender_name: input.senderName,
        is_anonymous: input.isAnonymous,
        message_title: input.messageTitle,
        message_content: input.messageContent,
        word_count: input.wordCount,
        submission_fingerprint: input.submissionFingerprint,
      })
      .select("id, created_at")
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new DuplicateMessageError();
      }
      throw new Error(`Supabase createMessage failed: ${error.message}`);
    }

    return { id: data.id, createdAt: data.created_at };
  }

  async getMessageCount(collectionId: string): Promise<number> {
    const supabase = getSupabaseAdmin();
    const { count, error } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("collection_id", collectionId);

    if (error) {
      throw new Error(`Supabase getMessageCount failed: ${error.message}`);
    }

    return count ?? 0;
  }

  async getMessagesByCollectionId(collectionId: string): Promise<MessageRecord[]> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("messages")
      .select(
        "id, collection_id, sender_name, is_anonymous, message_title, message_content, word_count, created_at"
      )
      .eq("collection_id", collectionId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(
        `Supabase getMessagesByCollectionId failed: ${error.message}`
      );
    }

    return (data ?? []).map((row) => ({
      id: row.id,
      collectionId: row.collection_id,
      senderName: row.sender_name,
      isAnonymous: row.is_anonymous,
      messageTitle: row.message_title,
      messageContent: row.message_content,
      wordCount: row.word_count,
      createdAt: row.created_at,
    }));
  }

  async consumeRateLimit(
    key: string,
    limit: number,
    windowSeconds: number,
    nowMs: number
  ): Promise<RateLimitResult> {
    const supabase = getSupabaseAdmin();
    const nextResetIso = new Date(nowMs + windowSeconds * 1000).toISOString();

    const { data: existing, error: selectErr } = await supabase
      .from("rate_limits")
      .select("count, reset_at")
      .eq("key", key)
      .maybeSingle();

    if (selectErr) {
      throw new Error(`Supabase rate limit read failed: ${selectErr.message}`);
    }

    if (!existing || Date.parse(existing.reset_at) <= nowMs) {
      const { error: upsertErr } = await supabase.from("rate_limits").upsert({
        key,
        count: 1,
        reset_at: nextResetIso,
      });
      if (upsertErr) {
        throw new Error(`Supabase rate limit write failed: ${upsertErr.message}`);
      }
      return {
        allowed: true,
        remaining: Math.max(0, limit - 1),
        retryAfterSeconds: windowSeconds,
      };
    }

    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((Date.parse(existing.reset_at) - nowMs) / 1000)
    );

    if (existing.count >= limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    const nextCount = existing.count + 1;
    const { error: updateErr } = await supabase
      .from("rate_limits")
      .update({ count: nextCount })
      .eq("key", key);

    if (updateErr) {
      throw new Error(`Supabase rate limit update failed: ${updateErr.message}`);
    }

    return {
      allowed: true,
      remaining: Math.max(0, limit - nextCount),
      retryAfterSeconds,
    };
  }
}
