import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/auth/session";
import { removeUserTimetableClassForSession } from "@/lib/personal-timetable";
import { removeUserTimetableClassJson } from "@/lib/timetable-route-handlers";
import { SupabaseConfigError } from "@/lib/supabase/rest";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ classId: string }>;
};

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { classId } = await params;
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  }

  try {
    const result = await removeUserTimetableClassJson({
      readSession: async () => session,
      removeClass: removeUserTimetableClassForSession,
    }, classId);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json(
      { ok: false, error: { code: "timetable_remove_failed", message: "Failed to remove timetable class" } },
      { status },
    );
  }
}
