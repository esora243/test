import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/auth/session";
import { deleteJobBookmarkForSession, saveJobBookmarkForSession } from "@/lib/bookmarks";
import { deleteJobBookmarkJson, saveJobBookmarkJson } from "@/lib/bookmark-route-handlers";
import { SupabaseConfigError } from "@/lib/supabase/rest";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ jobId: string }>;
};

export async function POST(_request: Request, { params }: RouteContext) {
  const { jobId } = await params;
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  }

  try {
    const result = await saveJobBookmarkJson({
      readSession: async () => session,
      saveBookmark: saveJobBookmarkForSession,
    }, jobId);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json(
      { ok: false, error: { code: "bookmark_save_failed", message: "Failed to save bookmark" } },
      { status },
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { jobId } = await params;
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  }

  try {
    const result = await deleteJobBookmarkJson({
      readSession: async () => session,
      deleteBookmark: deleteJobBookmarkForSession,
    }, jobId);
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json(
      { ok: false, error: { code: "bookmark_delete_failed", message: "Failed to delete bookmark" } },
      { status },
    );
  }
}
