import { deleteActivityBookmarkForSession, saveActivityBookmarkForSession } from "@/lib/bookmarks";
import { deleteActivityBookmarkJson, saveActivityBookmarkJson } from "@/lib/bookmark-route-handlers";
import { guardedSessionJsonRoute } from "@/lib/next-json-route";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ activityId: string }>;
};

export async function POST(request: Request, { params }: RouteContext) {
  const { activityId } = await params;
  return guardedSessionJsonRoute(
    request,
    { code: "bookmark_save_failed", message: "Failed to save bookmark" },
    (session) => saveActivityBookmarkJson({ saveBookmark: saveActivityBookmarkForSession }, session, activityId),
  );
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const { activityId } = await params;
  return guardedSessionJsonRoute(
    request,
    { code: "bookmark_delete_failed", message: "Failed to delete bookmark" },
    (session) => deleteActivityBookmarkJson({ deleteBookmark: deleteActivityBookmarkForSession }, session, activityId),
  );
}
