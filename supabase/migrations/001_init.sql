-- New Year 2027 Time Capsule - Supabase PostgreSQL Schema & Security Policies
-- Global unlock instant: January 1, 2027 00:00:00 Asia/Kolkata (IST) = 2026-12-31 18:30:00 UTC

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_name TEXT NOT NULL CHECK (char_length(trim(recipient_name)) BETWEEN 1 AND 60),
  public_slug TEXT NOT NULL UNIQUE CHECK (public_slug ~ '^[a-z0-9-]{4,64}$'),
  owner_token_hash TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  unlock_at TIMESTAMPTZ NOT NULL DEFAULT TIMESTAMPTZ '2026-12-31 18:30:00+00'
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id UUID NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL CHECK (char_length(trim(sender_name)) BETWEEN 1 AND 60),
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  message_title TEXT CHECK (message_title IS NULL OR char_length(message_title) <= 120),
  message_content TEXT NOT NULL CHECK (char_length(trim(message_content)) BETWEEN 1 AND 50000),
  word_count INTEGER NOT NULL CHECK (word_count BETWEEN 1 AND 5000),
  submission_fingerprint TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  reset_at TIMESTAMPTZ NOT NULL
);

-- Indexes for high scale (10,000+ independent collections)
CREATE INDEX IF NOT EXISTS idx_collections_public_slug ON public.collections(public_slug);
CREATE INDEX IF NOT EXISTS idx_collections_owner_token_hash ON public.collections(owner_token_hash);
CREATE INDEX IF NOT EXISTS idx_messages_collection_created ON public.messages(collection_id, created_at ASC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_dedup ON public.messages(collection_id, submission_fingerprint);
CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at ON public.rate_limits(reset_at);

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Strict RLS policies:
-- Public anon/authenticated roles cannot read owner_token_hash or locked messages directly.
-- All API reads and writes run on the Next.js server with the service_role key,
-- which enforces server-side unlock timestamps and owner token verification.
-- Defense-in-depth policy: even if queried directly, messages remain locked until 2026-12-31 18:30:00+00.
DROP POLICY IF EXISTS "Deny direct anon select on collections" ON public.collections;
CREATE POLICY "Deny direct anon select on collections"
  ON public.collections
  FOR SELECT
  TO anon, authenticated
  USING (false);

DROP POLICY IF EXISTS "Deny direct anon select on messages before unlock" ON public.messages;
CREATE POLICY "Deny direct anon select on messages before unlock"
  ON public.messages
  FOR SELECT
  TO anon, authenticated
  USING (false);

DROP POLICY IF EXISTS "Deny direct anon insert on messages" ON public.messages;
CREATE POLICY "Deny direct anon insert on messages"
  ON public.messages
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (false);

DROP POLICY IF EXISTS "Deny direct anon access on rate_limits" ON public.rate_limits;
CREATE POLICY "Deny direct anon access on rate_limits"
  ON public.rate_limits
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);
