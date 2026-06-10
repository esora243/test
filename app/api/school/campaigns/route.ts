import { NextResponse } from "next/server";
import { allCampaigns } from "@/lib/data";

/**
 * GET /api/school/campaigns
 *
 * 学校ページの上部 FloatingBanner に表示するキャンペーン候補を返す。
 * Direct DB Access を排除するため、当面はサーバー側で lib/data の固定配列を返す。
 * Phase 2 で Cloud SQL ベースの campaigns テーブルから取得する実装に置換予定。
 */
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { ok: true, items: allCampaigns },
    {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      },
    },
  );
}
