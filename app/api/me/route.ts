import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/auth/session";
import { getMeForSession } from "@/lib/users";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  }

  try {
    const me = await getMeForSession(session);
    if (!me) {
      return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
    }
    return NextResponse.json({ ok: true, item: me });
  } catch {
    return NextResponse.json({ ok: false, error: { code: "internal_error", message: "Failed to fetch profile" } }, { status: 500 });
  }
}
