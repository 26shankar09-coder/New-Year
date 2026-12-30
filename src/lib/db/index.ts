import { SqliteRepository } from "./sqlite";
import { SupabaseRepository } from "./supabase";
import type { CapsuleRepository } from "./types";

let repoInstance: CapsuleRepository | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function getRepository(): CapsuleRepository {
  if (repoInstance) return repoInstance;

  if (isSupabaseConfigured()) {
    repoInstance = new SupabaseRepository();
  } else {
    if (process.env.VERCEL === "1" || process.env.VERCEL_ENV === "production") {
      throw new Error(
        "Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are required in production."
      );
    }
    repoInstance = new SqliteRepository();
  }

  return repoInstance;
}
