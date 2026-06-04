# Hugmeid Web — UI/UX 移植 変更箇所一覧 (v1.2)

**作成日**: 2026-06-03
**移植元 (UI/UX)**: `kakunin-main`
**移植先 (バックエンド維持)**: `hugmeid-web` (develop)
**生成物バージョン**: hugmeid-web v1.2.0

---

## 1. 移植方針サマリ

| 区分                          | 方針                                                                                                              |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| バックエンド (`app/api/**`)   | **完全保護**。LINE LIFF 認証 / Cloud SQL / セッション / Bookmark API 等は一切変更なし                             |
| デザインシステム              | `kakunin-main` (Hugmeid mock) に準拠した Tailwind 拡張・CSS 変数・アニメーションを取り込み                        |
| ナビゲーション                | **PC: 上部ヘッダー / SP: ボトムナビ** のレスポンシブ構成 (kakunin 版 AppLayout 由来)                              |
| 各画面 (`app/**/page.tsx`)    | kakunin 版の Client Component 直書きパターンに統一 (旧 `XxxPageClient.tsx` 分割は廃止)                            |
| 認証 / 保存 (Context)         | **hugmeid-web 版を温存** (LIFF ID Token → Supabase JWT → Bookmark API 連携)。kakunin 版の localStorage モックは不採用 |
| 新規ページ                    | `/articles` (記事統合一覧 / 詳細)、`/activities/admin/inquiries` (管理画面) を新規追加                            |
| 新規コンポーネント            | `AdBanner` / `FloatingBanner`                                                                                     |
| 削除                          | `AppShell` / `ActiveNavLink` / 各 `XxxPageClient.tsx` / `SchoolWorkspace*` / `Connect*Panel.tsx`                   |
| データ取得フォールバック      | kakunin 版が直接 Supabase REST を叩いていた箇所は `lib/supabase/rest.ts` を新規追加し、そのまま温存               |
| テスト                        | バックエンドの 103 テストは無変更。`production-readiness-artifacts.test.ts` の 5 件を新 UI 構造向けに更新          |

---

## 2. 変更ファイル全リスト

### 2.1 新規追加 (Added)

| ファイル                                            | 用途                                                                  |
| --------------------------------------------------- | --------------------------------------------------------------------- |
| `app/articles/page.tsx`                             | ★ 記事統合一覧 (school + activity をマージ表示、検索・カテゴリ絞込み) |
| `app/articles/[id]/page.tsx`                        | ★ 記事詳細 (Supabase REST 経由)                                        |
| `app/activities/admin/inquiries/page.tsx`           | ★ お問い合わせ管理画面 (Phase 1 暫定)                                  |
| `components/AppLayout.tsx`                          | レスポンシブ全体シェル (旧 `AppShell` 置換)                            |
| `components/AdBanner.tsx`                           | 汎用広告バナー (header / footer / infeed)                              |
| `components/FloatingBanner.tsx`                     | 上部スティッキー広告 (Push 風)                                          |
| `lib/supabase/rest.ts`                              | Supabase REST フォールバックフェッチャ (kakunin 由来 UI が利用)         |

### 2.2 上書き / 改修 (Modified)

#### デザインシステム

| ファイル              | 変更内容                                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `tailwind.config.ts`  | `colors.brand.*` (orange 50/100/400/500/600, rose accent) 追加 / `slide-in-from-top` animation 追加                       |
| `app/globals.css`     | `--brand-primary` / `--brand-accent` / `--info-blue` / `--surface-warm` / `--pb-safe` 等 CSS 変数追加 / `.pb-safe` / `.animate-scroll-left` / `.animate-slide-in-from-top` 追加 |

#### コア構造

| ファイル                    | 変更内容                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------- |
| `app/layout.tsx`            | `AppShell` → `SavedItemsBoundary + AppLayout` に置換 / `viewport.themeColor: "#F97316"` 追加 / Metadata template 化 |
| `components/LoginModal.tsx` | デザインを Hugmeid mock 準拠 (グラデ H ロゴ) に置換。シグネチャ (`onLogin: () => Promise<void>` + `error`) は維持 |
| `components/JobFilterModal.tsx` | Hugmeid mock デザインに合わせて border / アイコン微調整 (機能 API 互換)                              |
| `components/SaveButton.tsx`     | Hugmeid mock デザイン (orange-50 背景・compact モード) に置換 (機能 API 互換)                          |

#### 各画面 (page.tsx 直書き化 + Hugmeid mock デザイン適用)

| ファイル                                            | 主な変更                                                                                                 |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `app/page.tsx`                                      | Home (`/school` リダイレクト) に簡素化                                                                   |
| `app/jobs/page.tsx`                                 | kakunin 版に置換 (Supabase REST 直接取得 + JobFilterModal)                                                |
| `app/jobs/[id]/page.tsx`                            | kakunin 版に置換 + `useSavedItems().toggleSaved` の **async/await 対応** + try/catch                     |
| `app/profile/page.tsx`                              | kakunin 版に置換 (Hugmeid mock マイページ + 通知設定スタブ)                                                |
| `app/profile/edit/page.tsx`                         | kakunin 版に置換 (ローカル `data.ts` の profile*Options を利用)                                          |
| `app/register/page.tsx`                             | kakunin 版に置換 (5 ステップフォーム)                                                                    |
| `app/saved/page.tsx`                                | kakunin 版に置換 + `removeSaved` を `void` で fire-and-forget 対応                                       |
| `app/campaign/page.tsx`                             | kakunin 版に置換                                                                                          |
| `app/campaign/[id]/page.tsx`                        | kakunin 版に置換 + `toggleSaved` の async/await 対応                                                       |
| `app/sponsors/page.tsx`                             | Platinum / Gold / Supporter 3 階層レイアウト (Hugmeid mock 準拠)                                          |
| `app/connect/page.tsx`                              | お問い合わせフォーム + FAQ を 1 ページに統合 (旧 `ConnectPageClient/ContactPanel/FaqPanel` 統合)         |
| `app/activities/page.tsx`                           | 学生団体 / 留学情報 / 記事タブ統合                                                                       |
| `app/activities/groups/[id]/page.tsx`               | 学生団体詳細 (Hugmeid mock)                                                                              |
| `app/school/page.tsx`                               | Timetable / Syllabus / Articles / ClassDetail を 1 ファイルに統合 (旧 `SchoolWorkspaceClient` 等を統合) |
| `app/school/articles/[id]/page.tsx`                 | 学校記事詳細                                                                                              |

#### lib / 設定

| ファイル                  | 変更内容                                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------------------- |
| `lib/types.ts`            | `UserProfile` / `Job` / `TimetableCell` を追加 (kakunin UI 要件)。既存型は完全保持                    |
| `lib/data.ts`             | `profileGenderOptions` / `profileGradeOptions` / `profileClubOptions` / `profileSpecialtyOptions` / `timetableDays` / `timetableDates` / `timetableGrid` / `allJobs` / `jobCategories` 追加 |
| `lib/job-dto.ts`          | `JobResponse = { ok: true; item: JobDetailDto }` 型を末尾に追加                                       |
| `package.json`            | version `0.1.0` → `1.2.0` / `clsx` `^2.1.1` / `tailwind-merge` `^3.2.0` 依存追加                       |
| `.env.example`            | `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` を追記                                    |

#### テスト

| ファイル                                          | 変更内容                                                                                              |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `tests/production-readiness-artifacts.test.ts`    | 旧 `XxxPageClient` 参照 5 件を新 UI 構造 (page.tsx 直書き / AppLayout) 向けにアサーション更新           |

### 2.3 削除 (Removed)

| ファイル                                                | 理由                                                          |
| ------------------------------------------------------- | ------------------------------------------------------------- |
| `components/AppShell.tsx`                               | `AppLayout` に置換                                            |
| `components/ActiveNavLink.tsx`                          | `AppLayout` 内 `isActivePath()` に統合                         |
| `app/jobs/JobsPageClient.tsx`                           | `app/jobs/page.tsx` に統合                                    |
| `app/jobs/[id]/JobDetailPageClient.tsx`                 | `app/jobs/[id]/page.tsx` に統合                               |
| `app/profile/ProfilePageClient.tsx`                     | `app/profile/page.tsx` に統合                                 |
| `app/profile/edit/ProfileEditPageClient.tsx`            | `app/profile/edit/page.tsx` に統合                            |
| `app/register/RegisterPageClient.tsx`                   | `app/register/page.tsx` に統合                                |
| `app/saved/SavedPageClient.tsx`                         | `app/saved/page.tsx` に統合                                   |
| `app/campaign/[id]/CampaignDetailPageClient.tsx`        | `app/campaign/[id]/page.tsx` に統合                           |
| `app/connect/ConnectPageClient.tsx`                     | `app/connect/page.tsx` に統合                                 |
| `app/connect/ContactPanel.tsx`                          | `app/connect/page.tsx` に統合                                 |
| `app/connect/FaqPanel.tsx`                              | `app/connect/page.tsx` に統合                                 |
| `app/school/SchoolPageClient.tsx`                       | `app/school/page.tsx` に統合                                  |
| `app/school/SchoolArticlesTab.tsx`                      | `app/school/page.tsx` に統合                                  |
| `app/school/SchoolClassDetailView.tsx`                  | `app/school/page.tsx` に統合                                  |
| `app/school/SchoolSyllabusTab.tsx`                      | `app/school/page.tsx` に統合                                  |
| `app/school/SchoolTimetableTab.tsx`                     | `app/school/page.tsx` に統合                                  |
| `app/school/SchoolWorkspaceClient.tsx`                  | `app/school/page.tsx` に統合                                  |
| `app/school/school-workspace-shared.ts`                 | `app/school/page.tsx` に統合 (型は `lib/types.ts` に集約)     |

### 2.4 完全保護 (Untouched — 0 lines changed)

以下のディレクトリ・ファイルは **一切変更していません**:

- `app/api/**` — 全 API ルート (auth / me / profile / syllabus / timetable / jobs / health)
- `lib/auth/**` — LIFF / LINE / セッショントークン
- `lib/db/**` — Cloud SQL Pool + 環境判定
- `lib/security/**` — Rate limit / Request / URL バリデーション
- `lib/liff/client.ts` — `@line/liff` ラッパー
- `lib/api-client.ts` / `lib/api-query.ts` / `lib/api-results.ts` / `lib/next-json-route.ts`
- `lib/bookmark*.ts` / `lib/bookmarks.ts` / `lib/class-detail*.ts` / `lib/profile.ts` / `lib/jobs.ts` / `lib/personal-timetable.ts` / `lib/timetable*.ts` / `lib/users.ts` / `lib/saved-items.ts` / `lib/site.ts` / `lib/public-cache.ts`
- `components/AuthContext.tsx` / `components/AuthBoundary.tsx` / `components/LoginModalHost.tsx` / `components/AppToaster.tsx` / `components/AppBrowserChrome.tsx` / `components/SavedItemsContext.tsx` / `components/SavedItemsBoundary.tsx`
- `cloudsql/**` (migrations / seeds)
- `scripts/run-node-tests.mjs`
- `proxy.ts` / `next.config.mjs` / `postcss.config.mjs` / `eslint.config.mjs` / `tsconfig*.json`
- `tests/**` (`production-readiness-artifacts.test.ts` の 5 件以外は完全無変更)
- `docs/**` / `.github/**` / `.gitignore` / `.gcloudignore`

---

## 3. 検証結果

| 検証項目                                   | 結果                                                    |
| ------------------------------------------ | ------------------------------------------------------- |
| `npx tsc --noEmit` (TypeScript 型検査)     | ✅ **エラー 0 件**                                       |
| `npm test` (108 テスト)                    | ✅ **108 / 108 PASS**                                    |
| バックエンド API ルート互換性              | ✅ 全 API ルートと lib バックエンド層は無変更            |
| LIFF + Supabase JWT 認証フロー             | ✅ AuthContext / LoginModalHost / AppBrowserChrome 維持 |
| Bookmark API 連携 (`/api/me/bookmarks`)    | ✅ `SavedItemsContext` (hugmeid-web 版) 維持             |

---

## 4. 互換性の注意点

### 4.1 `useSavedItems().toggleSaved` の async 化

`hugmeid-web` 版 `toggleSaved` は `Promise<boolean>` を返します。kakunin-main 由来コードに対し以下を**最小調整**しました:

- `app/jobs/[id]/page.tsx` — `handleSave` を `async` 化、`await toggleSaved(...)`、エラー時 toast.error
- `app/campaign/[id]/page.tsx` — 同上
- `app/saved/page.tsx` — `removeSaved` を `void` で fire-and-forget (戻り値未使用)

### 4.2 `lib/supabase/rest.ts` の併用について

kakunin-main 由来の以下のページは Next.js API ルートを経由せず、ブラウザから直接 Supabase PostgREST を呼び出します:

- `/articles`, `/articles/[id]`, `/school/articles/[id]`
- `/sponsors`, `/campaign`, `/campaign/[id]`
- `/connect` (FAQ 取得・お問い合わせ送信)
- `/activities`, `/activities/admin/inquiries`

これらは **本番運用までに Cloud SQL ベース API ルートへ順次移行する想定**です (技術スタック設計書 v1.2 §6 参照)。現状は `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` 環境変数を設定すれば動作します。

### 4.3 `app/school/page.tsx` (1 ファイル統合)

旧 `SchoolWorkspaceClient + SchoolTimetableTab + SchoolSyllabusTab + SchoolArticlesTab + SchoolClassDetailView` を 1 ファイル (`app/school/page.tsx` ≒ 746 行) に統合しました。
従来 hugmeid-web が利用していた `/api/me/timetable` `/api/syllabus/...` API は **削除していません**が、kakunin 由来 UI は Supabase REST から `timetable_classes` / `class_tasks` を取得します。今後の統合タスクとして、`app/school/page.tsx` 内の `supabaseRestFetch` を `fetch("/api/me/timetable")` 等に差し替えることを推奨します (詳細は技術スタック設計書 v1.2 §6 ロードマップ参照)。

---

## 5. デプロイ手順 (差分なし — 既存の `docs/production-deployment-checklist.md` を参照)

```bash
npm install
cp .env.example .env.local  # 環境変数を設定 (Supabase URL/Anon Key も追加)
npm run typecheck            # ✅ 通過確認
npm run test                 # ✅ 108/108 通過確認
npm run build
npm start
```

---

## 6. 設計書更新

以下 4 文書を本移植に合わせて v1.2 / v1.4 に更新しました (`docs/` ディレクトリ参照):

| 設計書                       | バージョン   | 更新概要                                                                |
| ---------------------------- | ------------ | ----------------------------------------------------------------------- |
| `技術スタック_v1.2.md`       | v1.1 → v1.2  | レスポンシブナビ追加 / Supabase REST フォールバック明記 / clsx・tailwind-merge 追加 |
| `要件定義書_v1.4.md`         | v1.3 → v1.4  | `/articles` 新規追加 / `/activities/admin/inquiries` 追加 / モバイルボトムナビ要件 |
| `画面遷移_v1.2.md`           | v1.1 → v1.2  | 5+1 タブ + SP ボトムナビ反映 / `/articles` `/admin/inquiries` 追加        |
| `認証設計_v1.2.md`           | v1.1 → v1.2  | `LoginModal` グラデ H ロゴ反映 / `AppBrowserChrome` ↔ `AppLayout` 連携  |
