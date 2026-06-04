import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/auth/session";
import { getClassMemoForSession, putClassMemoForSession } from "@/lib/class-detail";
import { getClassMemoJson, putClassMemoJson } from "@/lib/class-detail-route-handlers";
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
    const result = await getClassMemoJson({ readSession: async () => session, getMemo: getClassMemoForSession }, classId);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json({ ok: false, error: { code: "class_memo_fetch_failed", message: "Failed to fetch class memo" } }, { status });
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  const { classId } = await params;
  const session = await readSessionFromCookies();
  if (!session) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  try {
    const body = await request.json().catch(() => null);
    const result = await putClassMemoJson({ readSession: async () => session, putMemo: putClassMemoForSession }, classId, body);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json({ ok: false, error: { code: "class_memo_save_failed", message: "Failed to save class memo" } }, { status });
  }
}
