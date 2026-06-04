import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/auth/session";
import { addClassTaskForSession, listClassTasksForSession } from "@/lib/class-detail";
import { addClassTaskJson, listClassTasksJson } from "@/lib/class-detail-route-handlers";
import { SupabaseConfigError } from "@/lib/supabase/rest";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ classId: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const { classId } = await params;
  const session = await readSessionFromCookies();
  if (!session) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  try {
    const result = await listClassTasksJson({ readSession: async () => session, listTasks: listClassTasksForSession }, classId);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json({ ok: false, error: { code: "class_tasks_fetch_failed", message: "Failed to fetch class tasks" } }, { status });
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  const { classId } = await params;
  const session = await readSessionFromCookies();
  if (!session) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  try {
    const body = await request.json().catch(() => null);
    const result = await addClassTaskJson({ readSession: async () => session, addTask: addClassTaskForSession }, classId, body);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json({ ok: false, error: { code: "class_task_create_failed", message: "Failed to create class task" } }, { status });
  }
}
