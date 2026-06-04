import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/auth/session";
import { listClassTagsForSession, upsertClassTagsForSession } from "@/lib/class-detail";
import { listClassTagsJson, upsertClassTagsJson } from "@/lib/class-detail-route-handlers";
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
    const result = await listClassTagsJson({ readSession: async () => session, listTags: listClassTagsForSession }, classId);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json({ ok: false, error: { code: "class_tags_fetch_failed", message: "Failed to fetch class tags" } }, { status });
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  const { classId } = await params;
  const session = await readSessionFromCookies();
  if (!session) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  try {
    const body = await request.json().catch(() => null);
    const result = await upsertClassTagsJson({ readSession: async () => session, upsertTags: upsertClassTagsForSession }, classId, body);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json({ ok: false, error: { code: "class_tags_save_failed", message: "Failed to save class tags" } }, { status });
  }
}
