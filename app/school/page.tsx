import type { Metadata } from "next";
import { SchoolWorkspaceClient } from "./SchoolWorkspaceClient";

/**
 * /school (Server Component)
 *
 * 学校ワークスペースのエントリポイント。
 * 実体はクライアントコンテナ (SchoolWorkspaceClient) に委譲。
 *  - SWR でデータ取得・15 秒ポーリング
 *  - コンテナ・プレゼンター・パターン (Step 1〜4)
 */

export const metadata: Metadata = {
  title: "学校",
  description: "時間割・シラバス・勉強系記事を一つの画面で管理できます。",
};

export const dynamic = "force-dynamic";

export default function SchoolPage() {
  return <SchoolWorkspaceClient />;
}
