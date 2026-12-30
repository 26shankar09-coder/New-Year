import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { getUnlockMeta } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const repo = getRepository();
    return NextResponse.json(
      {
        status: "ok",
        database: repo.backendName,
        ...getUnlockMeta(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Health check error:", err);
    return NextResponse.json(
      { status: "error", error: "Service unavailable" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
