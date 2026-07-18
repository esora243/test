import { deleteContentBookmarkForSession, saveContentBookmarkForSession } from "@/lib/bookmarks";
import { deleteContentBookmarkJson, saveContentBookmarkJson } from "@/lib/bookmark-route-handlers";
import { guardedSessionJsonRoute } from "@/lib/next-json-route";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ contentId: string }>;
};

export async function POST(request: Request, { params }: RouteContext) {
  const { contentId } = await params;
  return guardedSessionJsonRoute(
    request,
    { code: "bookmark_save_failed", message: "Failed to save bookmark" },
    (session) => saveContentBookmarkJson({ saveBookmark: saveContentBookmarkForSession }, session, contentId),
  );
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const { contentId } = await params;
  return guardedSessionJsonRoute(
    request,
    { code: "bookmark_delete_failed", message: "Failed to delete bookmark" },
    (session) => deleteContentBookmarkJson({ deleteBookmark: deleteContentBookmarkForSession }, session, contentId),
  );
}
