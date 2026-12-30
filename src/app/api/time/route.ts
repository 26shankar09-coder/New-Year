import { NextResponse } from "next/server";
import { getUnlockMeta } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getUnlockMeta(), {
    headers: { "Cache-Control": "no-store" },
  });
}
