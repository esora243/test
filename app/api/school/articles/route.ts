import { NextResponse } from "next/server";
import { schoolArticles } from "@/lib/data";

/**
 * GET /api/school/articles
 *
 * 学校系の勉強記事一覧を返す。
 * Direct DB Access を排除するため、当面はサーバー側で lib/data の固定配列を返す。
 * Phase 2 で Cloud SQL ベースの articles テーブルから取得する実装に置換予定。
 */
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { ok: true, items: schoolArticles },
    {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      },
    },
  );
}
