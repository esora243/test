import { NextResponse } from "next/server";
import { getProfileOptions } from "@/lib/users";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ ok: true, item: await getProfileOptions() });
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "internal_error", message: "Failed to fetch profile options" } },
      { status: 500 },
    );
  }
}
