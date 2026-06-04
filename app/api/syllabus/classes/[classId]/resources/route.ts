import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/auth/session";
import { addClassResourceForSession, listClassResourcesForSession } from "@/lib/class-detail";
import { addClassResourceJson, listClassResourcesJson } from "@/lib/class-detail-route-handlers";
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
    const result = await listClassResourcesJson({ readSession: async () => session, listResources: listClassResourcesForSession }, classId);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json({ ok: false, error: { code: "class_resources_fetch_failed", message: "Failed to fetch class resources" } }, { status });
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  const { classId } = await params;
  const session = await readSessionFromCookies();
  if (!session) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  try {
    const body = await request.json().catch(() => null);
    const result = await addClassResourceJson({ readSession: async () => session, addResource: addClassResourceForSession }, classId, body);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json({ ok: false, error: { code: "class_resource_create_failed", message: "Failed to create class resource" } }, { status });
  }
}
