import { SqliteRepository } from "./sqlite";
import { resolveSupabaseConfig, SupabaseRepository } from "./supabase";
import type { CapsuleRepository } from "./types";

let repoInstance: CapsuleRepository | null = null;

export function isSupabaseConfigured(): boolean {
  const { url, serviceRoleKey } = resolveSupabaseConfig();
  return Boolean(url && serviceRoleKey);
}

export function getRepository(): CapsuleRepository {
  if (repoInstance) return repoInstance;

  if (isSupabaseConfigured()) {
    repoInstance = new SupabaseRepository();
  } else {
    if (process.env.VERCEL === "1" || process.env.VERCEL_ENV === "production") {
      throw new Error(
        "Supabase environment variables (SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY) are required in production."
      );
    }
    repoInstance = new SqliteRepository();
  }

  return repoInstance;
}
