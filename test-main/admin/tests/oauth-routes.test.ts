import assert from "node:assert/strict";
import test from "node:test";
import { GET as oauthStartRoute } from "../app/auth/google/route";
import { GET as oauthCallbackRoute } from "../app/auth/callback/route";
import { GET as logoutRoute } from "../app/logout/route";
import { adminApiRoute } from "../lib/api-route";
import { setAdminUserLookupForTests } from "../lib/auth/admin-session";
import {
  getGoogleOAuthFlowCookieName,
  setGoogleIdTokenVerifierForTests,
  setGoogleTokenExchangeForTests,
} from "../lib/auth/google-oauth";
import { ADMIN_GOOGLE_SESSION_COOKIE } from "../lib/auth/google-session";

const ORIGINAL_ENV = { ...process.env };

function resetEnv() {
  process.env = {
    ...ORIGINAL_ENV,
    HUGMEID_DEPLOY_ENV: "local",
    HUGMEID_DATABASE_ENV: "local",
    GOOGLE_OAUTH_CLIENT_ID: "google-client-id",
    GOOGLE_OAUTH_CLIENT_SECRET: "google-client-secret",
    GOOGLE_OAUTH_REDIRECT_URI: "https://admin.example.test/auth/callback",
    ADMIN_SESSION_SECRET: "12345678901234567890123456789012",
  };
}

test.beforeEach(resetEnv);
test.afterEach(() => {
  setAdminUserLookupForTests(null);
  setGoogleTokenExchangeForTests(null);
  setGoogleIdTokenVerifierForTests(null);
  process.env = { ...ORIGINAL_ENV };
});

function ownerIdentity(email = "owner@example.com") {
  return {
    adminId: "admin-owner",
    email,
    role: "owner" as const,
    isActive: true,
  };
}

function validGooglePayload(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    iss: "https://accounts.google.com",
    aud: "google-client-id",
    exp: Math.floor(Date.now() / 1000) + 60,
    email: "Owner@Example.COM ",
    email_verified: true,
    nonce: "nonce-from-cookie",
    ...overrides,
  };
}

function getSetCookie(response: Response, prefix: string): string {
  const header = response.headers.getSetCookie().find((value) => value.startsWith(prefix));
  assert.ok(header, `missing Set-Cookie header for ${prefix}`);
  return header;
}

function cookieValueFromSetCookie(setCookieHeader: string): string {
  return setCookieHeader.split(";")[0].split("=").slice(1).join("=");
}

test("OAuth start moves to the configured host before setting the flow cookie", async () => {
  const response = await oauthStartRoute(
    new Request("https://alternate.example.test/auth/google?returnTo=/contents"),
  );

  assert.equal(response.status, 307);
  assert.equal(response.headers.get("location"), "https://admin.example.test/auth/google?returnTo=%2Fcontents");
  assert.deepEqual(response.headers.getSetCookie(), []);
});

test("OAuth start trusts the external host forwarded by the deployment proxy", async () => {
  const response = await oauthStartRoute(
    new Request("http://0.0.0.0:8080/auth/google", {
      headers: {
        "x-forwarded-host": "admin.example.test",
        "x-forwarded-proto": "https",
      },
    }),
  );

  assert.equal(response.status, 307);
  assert.match(response.headers.get("location") ?? "", /^https:\/\/accounts\.google\.com\//);
  assert.ok(response.headers.getSetCookie().some((value) => value.startsWith(`${getGoogleOAuthFlowCookieName()}=`)));
});

async function callProtectedAdminRoute(sessionCookieValue: string) {
  const route = adminApiRoute("any", async (identity) => ({ ok: true, email: identity.email }));
  const response = await route(
    new Request("https://admin.example.test/api/probe", {
      headers: { cookie: `${ADMIN_GOOGLE_SESSION_COOKIE}=${cookieValueFromSetCookie(sessionCookieValue)}` },
    }),
  );
  return {
    response,
    body: (await response.json()) as { ok?: true; email?: string; error?: { code: string } },
  };
}

test("OAuth callback creates a Google session cookie that unlocks protected routes", async () => {
  process.env.HUGMEID_DEPLOY_ENV = "staging";
  process.env.HUGMEID_DATABASE_ENV = "staging";
  setAdminUserLookupForTests(async (email) => ownerIdentity(email));
  setGoogleTokenExchangeForTests(async () => ({ id_token: "id-token" }));

  const startResponse = await oauthStartRoute(new Request("https://admin.example.test/auth/google?returnTo=/contents"));
  const flowSetCookie = getSetCookie(startResponse, `${getGoogleOAuthFlowCookieName()}=`);
  const flowCookieValue = cookieValueFromSetCookie(flowSetCookie);
  const location = new URL(startResponse.headers.get("location") ?? "");
  const state = location.searchParams.get("state");
  const nonce = location.searchParams.get("nonce");
  assert.ok(state);
  assert.ok(nonce);

  setGoogleIdTokenVerifierForTests(async () => validGooglePayload({ nonce }));

  const callbackResponse = await oauthCallbackRoute(
    new Request(`http://localhost:8080/auth/callback?code=auth-code&state=${state}`, {
      headers: { cookie: `${getGoogleOAuthFlowCookieName()}=${flowCookieValue}` },
    }),
  );

  assert.equal(callbackResponse.status, 307);
  assert.equal(callbackResponse.headers.get("location"), "https://admin.example.test/contents");
  const sessionSetCookie = getSetCookie(callbackResponse, `${ADMIN_GOOGLE_SESSION_COOKIE}=`);
  assert.match(sessionSetCookie, /HttpOnly/);
  assert.match(sessionSetCookie, /SameSite=Lax/);
  assert.match(sessionSetCookie, /Secure/);

  const result = await callProtectedAdminRoute(sessionSetCookie);
  assert.equal(result.response.status, 200);
  assert.deepEqual(result.body, { ok: true, email: "owner@example.com" });
});

test("OAuth callback rejects bad state", async () => {
  process.env.HUGMEID_DEPLOY_ENV = "staging";
  process.env.HUGMEID_DATABASE_ENV = "staging";
  const startResponse = await oauthStartRoute(new Request("https://admin.example.test/auth/google"));
  const flowSetCookie = getSetCookie(startResponse, `${getGoogleOAuthFlowCookieName()}=`);
  setGoogleTokenExchangeForTests(async () => ({ id_token: "id-token" }));
  setGoogleIdTokenVerifierForTests(async () => validGooglePayload());

  const response = await oauthCallbackRoute(
    new Request("https://admin.example.test/auth/callback?code=auth-code&state=wrong-state", {
      headers: { cookie: `${getGoogleOAuthFlowCookieName()}=${cookieValueFromSetCookie(flowSetCookie)}` },
    }),
  );

  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), {
    error: { code: "session_invalid", message: "OAuth state is invalid" },
  });
});

test("OAuth callback rejects wrong audience, expired tokens, nonce mismatch, and unverified email", async () => {
  process.env.HUGMEID_DEPLOY_ENV = "staging";
  process.env.HUGMEID_DATABASE_ENV = "staging";
  const startResponse = await oauthStartRoute(new Request("https://admin.example.test/auth/google"));
  const flowSetCookie = getSetCookie(startResponse, `${getGoogleOAuthFlowCookieName()}=`);
  const location = new URL(startResponse.headers.get("location") ?? "");
  const state = location.searchParams.get("state");
  const nonce = location.searchParams.get("nonce");
  assert.ok(state);
  assert.ok(nonce);
  setGoogleTokenExchangeForTests(async () => ({ id_token: "id-token" }));

  const cases = [
    { payload: validGooglePayload({ aud: "wrong-audience", nonce }), expected: "session_invalid" },
    { payload: validGooglePayload({ exp: Math.floor(Date.now() / 1000) - 1, nonce }), expected: "session_invalid" },
    { payload: validGooglePayload({ nonce: "wrong-nonce" }), expected: "session_invalid" },
    { payload: validGooglePayload({ email_verified: false, nonce }), expected: "email_unverified" },
  ];

  for (const testCase of cases) {
    setGoogleIdTokenVerifierForTests(async () => testCase.payload);
    const response = await oauthCallbackRoute(
      new Request(`https://admin.example.test/auth/callback?code=auth-code&state=${state}`, {
        headers: { cookie: `${getGoogleOAuthFlowCookieName()}=${cookieValueFromSetCookie(flowSetCookie)}` },
      }),
    );
    const body = (await response.json()) as { error?: { code: string } };
    assert.equal(response.status, 403);
    assert.equal(body.error?.code, testCase.expected);
  }
});

test("OAuth callback rejects missing or inactive admin_users rows", async () => {
  process.env.HUGMEID_DEPLOY_ENV = "staging";
  process.env.HUGMEID_DATABASE_ENV = "staging";
  const startResponse = await oauthStartRoute(new Request("https://admin.example.test/auth/google"));
  const flowSetCookie = getSetCookie(startResponse, `${getGoogleOAuthFlowCookieName()}=`);
  const location = new URL(startResponse.headers.get("location") ?? "");
  const state = location.searchParams.get("state");
  const nonce = location.searchParams.get("nonce");
  assert.ok(state);
  assert.ok(nonce);
  setGoogleTokenExchangeForTests(async () => ({ id_token: "id-token" }));
  setGoogleIdTokenVerifierForTests(async () => validGooglePayload({ nonce }));

  setAdminUserLookupForTests(async () => null);
  let response = await oauthCallbackRoute(
    new Request(`https://admin.example.test/auth/callback?code=auth-code&state=${state}`, {
      headers: { cookie: `${getGoogleOAuthFlowCookieName()}=${cookieValueFromSetCookie(flowSetCookie)}` },
    }),
  );
  assert.equal(response.status, 403);
  assert.equal(((await response.json()) as { error?: { code: string } }).error?.code, "session_invalid");

  setAdminUserLookupForTests(async (email) => ({ ...ownerIdentity(email), isActive: false }));
  response = await oauthCallbackRoute(
    new Request(`https://admin.example.test/auth/callback?code=auth-code&state=${state}`, {
      headers: { cookie: `${getGoogleOAuthFlowCookieName()}=${cookieValueFromSetCookie(flowSetCookie)}` },
    }),
  );
  assert.equal(response.status, 403);
  assert.equal(((await response.json()) as { error?: { code: string } }).error?.code, "session_invalid");
});

test("logout clears session and OAuth flow cookies", async () => {
  process.env.HUGMEID_DEPLOY_ENV = "staging";
  process.env.HUGMEID_DATABASE_ENV = "staging";

  const response = await logoutRoute(new Request("http://localhost:8080/logout"));

  assert.equal(response.status, 307);
  assert.equal(response.headers.get("location"), "https://admin.example.test/");
  assert.ok(response.headers.getSetCookie().some((value) => value.startsWith(`${ADMIN_GOOGLE_SESSION_COOKIE}=`) && value.includes("Max-Age=0")));
  assert.ok(response.headers.getSetCookie().some((value) => value.startsWith(`${getGoogleOAuthFlowCookieName()}=`) && value.includes("Max-Age=0")));
});

test("OAuth routes fail closed when config or session secret is missing/weak", async () => {
  process.env.HUGMEID_DEPLOY_ENV = "staging";
  process.env.HUGMEID_DATABASE_ENV = "staging";

  delete process.env.GOOGLE_OAUTH_CLIENT_ID;
  let response = await oauthStartRoute(new Request("https://admin.example.test/auth/google"));
  assert.equal(response.status, 500);
  assert.equal(((await response.json()) as { error?: { code: string } }).error?.code, "config_missing");

  process.env.GOOGLE_OAUTH_CLIENT_ID = "google-client-id";
  process.env.ADMIN_SESSION_SECRET = "too-short";
  response = await oauthStartRoute(new Request("https://admin.example.test/auth/google"));
  assert.equal(response.status, 500);
  assert.equal(((await response.json()) as { error?: { code: string } }).error?.code, "config_missing");
});
