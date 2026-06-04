import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/auth/session";
import { addUserTimetableClassForSession, listUserTimetableForSession } from "@/lib/personal-timetable";
import { addUserTimetableClassJson, getUserTimetableJson } from "@/lib/timetable-route-handlers";
import { SupabaseConfigError } from "@/lib/supabase/rest";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  }

  try {
    const result = await getUserTimetableJson({
      readSession: async () => session,
      listTimetable: listUserTimetableForSession,
    });
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json(
      { ok: false, error: { code: "timetable_fetch_failed", message: "Failed to fetch timetable" } },
      { status },
    );
  }
}

export async function POST(request: Request) {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const result = await addUserTimetableClassJson({
      readSession: async () => session,
      addClass: addUserTimetableClassForSession,
    }, body);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json(
      { ok: false, error: { code: "timetable_add_failed", message: "Failed to add timetable class" } },
      { status },
    );
  }
}
