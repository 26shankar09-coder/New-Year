import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { getUnlockMeta } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const repo = getRepository();
    try {
      await repo.getCollectionBySlug("health-check-probe");
      return NextResponse.json(
        {
          status: "ok",
          database: repo.backendName,
          dbConnected: true,
          ...getUnlockMeta(),
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    } catch (dbErr) {
      const message =
        dbErr instanceof Error ? dbErr.message : "Database check failed";
      return NextResponse.json(
        {
          status: "degraded",
          database: repo.backendName,
          dbConnected: false,
          dbError: message,
          ...getUnlockMeta(),
        },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }
  } catch (err) {
    console.error("Health check error:", err);
    return NextResponse.json(
      { status: "error", error: "Service unavailable" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
