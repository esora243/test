import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/auth/session";
import { listJobBookmarksForSession } from "@/lib/bookmarks";
import { getBookmarksJson } from "@/lib/bookmark-route-handlers";
import { SupabaseConfigError } from "@/lib/supabase/rest";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  }

  try {
    const result = await getBookmarksJson({
      readSession: async () => session,
      listBookmarks: listJobBookmarksForSession,
    });
    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    const status = error instanceof SupabaseConfigError ? 503 : 500;
    return NextResponse.json(
      { ok: false, error: { code: "bookmarks_fetch_failed", message: "Failed to fetch bookmarks" } },
      { status },
    );
  }
}
