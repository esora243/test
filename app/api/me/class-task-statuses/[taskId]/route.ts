import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/auth/session";
import { putClassTaskStatusForSession } from "@/lib/class-detail";
import { putClassTaskStatusJson } from "@/lib/class-detail-route-handlers";
import { SupabaseConfigError } from "@/lib/supabase/rest";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ taskId: string }>;
};

export async function PUT(request: Request, { params }: RouteContext) {
  const { taskId } = await params;
  const session = await readSessionFromCookies();
  if (!session) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  try {
    const body = await request.json().catch(() => null);
    const result = await putClassTaskStatusJson({ readSession: async () => session, putTaskStatus: putClassTaskStatusForSession }, taskId, body);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json({ ok: false, error: { code: "class_task_status_save_failed", message: "Failed to save class task status" } }, { status });
  }
}
