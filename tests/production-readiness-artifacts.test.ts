import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const envExample = () => readFileSync(join(process.cwd(), ".env.example"), "utf8");
const deploymentChecklist = () =>
  readFileSync(join(process.cwd(), "docs/production-deployment-checklist.md"), "utf8");

test(".env.example covers production runtime environment variables without secrets", () => {
  const env = envExample();

  for (const variable of [
    "NEXT_PUBLIC_APP_NAME",
    "NEXT_PUBLIC_APP_DESCRIPTION",
    "NEXT_PUBLIC_SITE_URL",
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "NEXT_PUBLIC_LIFF_ID",
    "NEXT_PUBLIC_LINE_LOGIN_URL",
    "LINE_CHANNEL_ID",
    "LINE_CHANNEL_SECRET",
    "LINE_CHANNEL_ACCESS_TOKEN",
    "SESSION_SECRET",
    "HUGMEID_DEV_MOCK_AUTH",
    "NEXT_PUBLIC_DEFAULT_APPLY_URL",
    "NEXT_PUBLIC_SYLLABUS_URL",
    "NEXT_PUBLIC_CONTACT_EMAIL",
  ]) {
    assert.match(env, new RegExp(`^${variable}=`, "m"));
  }

  assert.match(env, /^HUGMEID_DEV_MOCK_AUTH=false$/m);
  assert.doesNotMatch(env, /service_role_[A-Za-z0-9]/);
  assert.doesNotMatch(env, /line_channel_secret_[A-Za-z0-9]/i);
  assert.doesNotMatch(env, /SESSION_SECRET=.{20,}/);
});

test("production deployment checklist documents release gates and boundary requirements", () => {
  const checklist = deploymentChecklist();

  for (const required of [
    "npm run test",
    "npm run typecheck",
    "npm run build",
    "npm audit --audit-level=moderate",
    "Do not deploy while any of these are failing.",
    "A failing audit blocks production deployment",
    "any future failure as a production deployment blocker",
    "supabase/verify_phase1_security.sql",
    "HUGMEID_DEV_MOCK_AUTH=false",
    "LIFF ID token -> /api/auth/line/session -> Hugmeid session cookie",
    "Do not expose raw `line_uid`",
    "service role keys out of browser code",
    "Missing `SESSION_SECRET` prevents session creation",
  ]) {
    assert.match(checklist, new RegExp(required.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});
