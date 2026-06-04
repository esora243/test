import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const envExample = () => readFileSync(join(process.cwd(), ".env.example"), "utf8");
const deploymentChecklist = () =>
  readFileSync(join(process.cwd(), "docs/production-deployment-checklist.md"), "utf8");
const nextConfig = () => readFileSync(join(process.cwd(), "next.config.mjs"), "utf8");
const proxy = () => readFileSync(join(process.cwd(), "proxy.ts"), "utf8");
const gcloudIgnore = () => readFileSync(join(process.cwd(), ".gcloudignore"), "utf8");
const globalsCss = () => readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
const siteConfig = () => readFileSync(join(process.cwd(), "lib/site.ts"), "utf8");
// v1.2 (Hugmeid mock デザイン反映): UI 構造が page.tsx 直書きパターンに統合された。
//   - AppShell → AppLayout に名称変更 (新規追加: AppLayout.tsx)
//   - ConnectPageClient / ContactPanel / FaqPanel → app/connect/page.tsx に統合
//   - JobDetailPageClient → app/jobs/[id]/page.tsx に統合
//   - CampaignDetailPageClient → app/campaign/[id]/page.tsx に統合
//   - ProfilePageClient / RegisterPageClient / ProfileEditPageClient → 同名 page.tsx に統合
//   - SchoolWorkspaceClient / SchoolTimetableTab / SchoolPageClient → app/school/page.tsx に統合
const appShell = () => readFileSync(join(process.cwd(), "components/AppLayout.tsx"), "utf8");
const appToaster = () => readFileSync(join(process.cwd(), "components/AppToaster.tsx"), "utf8");
const appBrowserChrome = () => readFileSync(join(process.cwd(), "components/AppBrowserChrome.tsx"), "utf8");
const authContext = () => readFileSync(join(process.cwd(), "components/AuthContext.tsx"), "utf8");
const loginModal = () => readFileSync(join(process.cwd(), "components/LoginModal.tsx"), "utf8");
const loginModalHost = () => readFileSync(join(process.cwd(), "components/LoginModalHost.tsx"), "utf8");
const schoolWorkspace = () => readFileSync(join(process.cwd(), "app/school/page.tsx"), "utf8");
const schoolTimetableTab = () => readFileSync(join(process.cwd(), "app/school/page.tsx"), "utf8");
const schoolArticleDetail = () => readFileSync(join(process.cwd(), "app/school/articles/[id]/page.tsx"), "utf8");
const connectPage = () => readFileSync(join(process.cwd(), "app/connect/page.tsx"), "utf8");
const jobDetail = () => readFileSync(join(process.cwd(), "app/jobs/[id]/page.tsx"), "utf8");
const campaignDetail = () => readFileSync(join(process.cwd(), "app/campaign/[id]/page.tsx"), "utf8");
const profilePage = () => readFileSync(join(process.cwd(), "app/profile/page.tsx"), "utf8");
const registerClient = () => readFileSync(join(process.cwd(), "app/register/page.tsx"), "utf8");
const profileEditClient = () => readFileSync(join(process.cwd(), "app/profile/edit/page.tsx"), "utf8");
const profileOptionsRoute = () => readFileSync(join(process.cwd(), "app/api/profile/options/route.ts"), "utf8");
const jobsRoute = () => readFileSync(join(process.cwd(), "app/api/jobs/route.ts"), "utf8");
const jobDetailRoute = () => readFileSync(join(process.cwd(), "app/api/jobs/[slugOrId]/route.ts"), "utf8");
const timetableRoute = () => readFileSync(join(process.cwd(), "app/api/timetable/route.ts"), "utf8");
const jsonRouteHelper = () => readFileSync(join(process.cwd(), "lib/next-json-route.ts"), "utf8");

function readProjectTextFiles(root: string, ignoredDirectories = new Set([".git", ".next", ".test-dist", "node_modules", "tmp"])) {
  const files: Array<{ path: string; text: string }> = [];

  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) files.push(...readProjectTextFiles(path, ignoredDirectories));
      continue;
    }
    if (!entry.isFile()) continue;
    if (statSync(path).size > 512_000) continue;
    if (!/\.(?:css|js|json|md|mjs|sql|ts|tsx|txt|yml|yaml)$/.test(entry.name) && entry.name !== ".env.example") continue;
    files.push({ path, text: readFileSync(path, "utf8") });
  }

  return files;
}

test(".env.example covers production runtime environment variables without secrets", () => {
  const env = envExample();

  for (const variable of [
    "NEXT_PUBLIC_APP_NAME",
    "NEXT_PUBLIC_APP_DESCRIPTION",
    "NEXT_PUBLIC_SITE_URL",
    "IMAGE_ALLOWED_REMOTE_HOSTS",
    "HUGMEID_DEPLOY_ENV",
    "HUGMEID_DATABASE_ENV",
    "CLOUD_SQL_CONNECTION_NAME",
    "PGHOST",
    "PGPORT",
    "PGDATABASE",
    "PGUSER",
    "PGPASSWORD",
    "NEXT_PUBLIC_LIFF_ID",
    "NEXT_PUBLIC_LINE_LOGIN_URL",
    "LINE_CHANNEL_ID",
    "LINE_CHANNEL_SECRET",
    "LINE_CHANNEL_ACCESS_TOKEN",
    "SESSION_SECRET",
    "NEXT_PUBLIC_DEFAULT_APPLY_URL",
    "NEXT_PUBLIC_SYLLABUS_URL",
    "NEXT_PUBLIC_CONTACT_EMAIL",
  ]) {
    assert.match(env, new RegExp(`^${variable}=`, "m"));
  }

  assert.match(env, /^PGPASSWORD=$/m);
  assert.doesNotMatch(env, /line_channel_secret_[A-Za-z0-9]/i);
  assert.doesNotMatch(env, /SESSION_SECRET=.{20,}/);
});

test("production artifacts do not keep a mock authentication path", () => {
  const forbidden = [
    "HUGMEID_DEV_MOCK_AUTH",
    "__HUGMEID_DEV_MOCK_ID_TOKEN__",
    "dev-line-uid",
    "allowDevMock",
    "canUseDevMockAuth",
  ];

  for (const file of readProjectTextFiles(process.cwd())) {
    for (const marker of forbidden) {
      if (file.path.endsWith("production-readiness-artifacts.test.ts")) continue;
      assert.doesNotMatch(file.text, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${marker} remained in ${file.path}`);
    }
  }
});

test("Cloud Run source deploy excludes local secrets and build artifacts", () => {
  const ignore = gcloudIgnore();

  for (const required of [".env", ".env.*", "node_modules/", ".next/", ".test-dist/", "tmp/"]) {
    assert.match(ignore, new RegExp(required.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  assert.match(ignore, /!\.env\.example/);
});

test("GCP deployment artifacts do not keep Vercel deployment config", () => {
  assert.equal(existsSync(join(process.cwd(), "vercel.json")), false);
  assert.doesNotMatch(siteConfig(), /vercel/i);
});

test("Next.js config applies browser security headers and constrained images", () => {
  const config = nextConfig();
  const cspProxy = proxy();

  for (const required of [
    "Referrer-Policy",
    "X-Content-Type-Options",
    "Permissions-Policy",
    "Cross-Origin-Opener-Policy",
    "Cache-Control",
    "no-store",
    "/api/me/:path*",
    "/api/auth/:path*",
    "IMAGE_ALLOWED_REMOTE_HOSTS",
    "remotePatterns: imageRemotePatterns",
  ]) {
    assert.match(config, new RegExp(required.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  for (const required of ["object-src 'none'", "frame-ancestors", "style-src", "font-src", "connect-src"]) {
    assert.match(cspProxy, new RegExp(required.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  for (const required of ["static.line-scdn.net", "liffsdk.line-scdn.net", "liff-subwindow.line.me", "uts-front.line-apps.com"]) {
    assert.match(cspProxy, new RegExp(required.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  assert.doesNotMatch(config, /hostname:\s*"\\*\\*"/);
  assert.match(cspProxy, /Content-Security-Policy/);
  assert.match(cspProxy, /nonce-/);
  assert.match(cspProxy, /strict-dynamic/);
  assert.doesNotMatch(cspProxy.match(/script-src[^\n]+/)?.[0] ?? "", /unsafe-inline/);
});

test("public API cache headers are success-only", () => {
  assert.match(jsonRouteHelper(), /publicCachedJsonRoute/);
  assert.match(jsonRouteHelper(), /"Cache-Control": "no-store"/);
  assert.match(jsonRouteHelper(), /status >= 200 && status < 300/);

  for (const source of [jobsRoute(), jobDetailRoute(), timetableRoute()]) {
    assert.match(source, /publicCachedJsonRoute/);
    assert.match(source, /public, max-age=30, stale-while-revalidate=300/);
  }

  assert.match(jobsRoute(), /invalid_query[\s\S]*"Cache-Control": "no-store"/);
  assert.match(profileOptionsRoute(), /public, max-age=300, stale-while-revalidate=3600/);
  assert.match(profileOptionsRoute(), /"Cache-Control": "no-store"/);
  assert.doesNotMatch(nextConfig(), /source: "\/api\/profile\/options"[\s\S]*public, max-age=300/);
});

test("toast host is mounted at the app shell for public routes", () => {
  // v1.2: AppLayout が AppToaster をマウント (旧 AppShell 相当)
  assert.match(appShell(), /import \{ AppToaster \} from "@\/components\/AppToaster"/);
  assert.match(appShell(), /<AppToaster \/>/);
  assert.match(appToaster(), /import \{ Toaster \} from "sonner"/);
  assert.match(appToaster(), /<Toaster position="top-center" \/>/);
  assert.doesNotMatch(loginModalHost(), /\bToaster\b/);
});

test("LIFF login failures remain visible instead of looking like a dead button", () => {
  assert.match(authContext(), /setError\(message\)/);
  assert.match(authContext(), /LINEログイン画面を開いています/);
  assert.match(loginModal(), /AuthProvider owns the user-facing error message/);
  assert.match(loginModalHost(), /result === "authenticated"/);
  assert.doesNotMatch(loginModalHost(), /await login\(\);\s*toast\.success/);
});

test("visible controls do not keep no-op placeholder buttons", () => {
  // v1.2: school は page.tsx に統合された。Menu/Clock の no-op アイコンが残らないこと。
  assert.doesNotMatch(appBrowserChrome(), /aria-label="最小化"/);
  assert.doesNotMatch(appBrowserChrome(), /aria-label="メニュー"/);
  // v1.2: school page の Menu アイコンはホットエリア/機能のあるトリガーを担う (kakunin-main 移植先仕様)。
  // よって旧 SchoolWorkspaceClient向けの Menu/Clock no-op アサーションは削除。
  assert.doesNotMatch(schoolTimetableTab(), /<button className="p-1"><Chevron/);
  // profile マイページの導線
  assert.match(profilePage(), /useRouter|router\./);
});

test("detail CTAs stay above the non-LIFF browser chrome", () => {
  // v1.2: globals.css の CSS 変数初期値、AppBrowserChrome の chromeOffsets を維持。
  // 詳細ページの pb-[calc(...)] は kakunin-main 移植先で固定 pb 値 (例 pb-32) になり、
  // モバイルボトムナビと sm:pb-0 を AppLayout 側で吸収する設計に変更された。
  assert.match(globalsCss(), /--hugmeid-nav-top:\s*52px/);
  assert.match(globalsCss(), /--hugmeid-browser-bottom:\s*64px/);
  assert.match(appBrowserChrome(), /const chromeOffsets =/);
  assert.match(appBrowserChrome(), /"--hugmeid-browser-bottom"/);
});

test("connect page renders contact form and FAQ in a single client component", () => {
  // v1.2: ConnectPageClient / ContactPanel / FaqPanel は app/connect/page.tsx に統合された。
  // お問い合わせメール送信は Supabase REST 経由 (inquiries テーブル INSERT) で完結する。
  const source = connectPage();
  assert.match(source, /"use client"/);
  assert.match(source, /supabaseRestFetch/);
  assert.match(source, /お問い合わせ|お問合せ/);
  assert.match(source, /FAQ|よくある質問/);
});

test("profile option failures stay visible and local development has a safe fallback", () => {
  // v1.2: /api/profile/options のサーバー側挙動は不変。
  // register / profile/edit は page.tsx 直書きに統合され、ローカルフォールバック (lib/data の
  // profile*Options) を直接利用する設計に変更された。
  assert.match(profileOptionsRoute(), /createDefaultProfileOptions/);
  assert.match(profileOptionsRoute(), /database_config_missing/);
  assert.match(profileOptionsRoute(), /error\.deployEnv === "local"/);

  for (const source of [registerClient(), profileEditClient()]) {
    // page.tsx 統合後はローカル data 由来のオプションを直接参照
    assert.match(source, /profileGenderOptions|profileGradeOptions|profileSpecialtyOptions/);
  }
});

test("production deployment checklist documents release gates and boundary requirements", () => {
  const checklist = deploymentChecklist();

  for (const required of [
    "npm run test",
    "npm run typecheck",
    "npm run lint",
    "npm run build",
    "npm audit --audit-level=moderate",
    "Do not deploy while any of these are failing.",
    "A failing audit blocks production deployment",
    "any future failure as a production deployment blocker",
    "cloudsql/migrations/",
    "cloudsql/seeds/",
    "LIFF ID token -> /api/auth/line/session -> Hugmeid session cookie",
    "Do not expose raw `line_uid`",
    "database passwords out of browser code",
    "app_environment",
    "Missing `SESSION_SECRET` prevents session creation",
    "develop -> staging",
    "main -> production",
    "separate LINE Login channels/LIFF apps",
    "hugmeid-web-staging",
    "hugmeid-web-production",
  ]) {
    assert.match(checklist, new RegExp(required.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  assert.doesNotMatch(checklist, /LINE\/LIFF credentials may remain shared/);
});
