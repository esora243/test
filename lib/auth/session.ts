import { cookies } from "next/headers";
import type { AuthSessionPayload } from "@/lib/auth/types";

const AUTH_SESSION_COOKIE = "hugmeid_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;

export class SessionError extends Error {
  code: "session_secret_missing" | "session_invalid";

  constructor(code: SessionError["code"], message: string) {
    super(message);
    this.name = "SessionError";
    this.code = code;
  }
}

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new SessionError("session_secret_missing", "SESSION_SECRET is required");
  }
  return secret;
}

function base64UrlEncode(input: string | Buffer) {
  return Buffer.from(input).toString("base64url");
}

function base64UrlDecode(input: string) {
  return Buffer.from(input, "base64url").toString("utf8");
}

async function sign(value: string, secret = getSessionSecret()) {
  const { createHmac } = await import("crypto");
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export async function createSessionToken(payload: AuthSessionPayload, now = Date.now()) {
  const expiresAt = Math.floor(now / 1000) + SESSION_TTL_SECONDS;
  const body = base64UrlEncode(JSON.stringify({ ...payload, exp: expiresAt }));
  return `${body}.${await sign(body)}`;
}

export async function verifySessionToken(token: string): Promise<AuthSessionPayload> {
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra) {
    throw new SessionError("session_invalid", "Session token shape is invalid");
  }
  const expected = await sign(body);
  const { timingSafeEqual } = await import("crypto");
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    throw new SessionError("session_invalid", "Session signature is invalid");
  }

  const parsed = JSON.parse(base64UrlDecode(body)) as AuthSessionPayload & { exp?: number };
  if (!parsed.userId || typeof parsed.exp !== "number" || parsed.exp <= Math.floor(Date.now() / 1000)) {
    throw new SessionError("session_invalid", "Session payload is invalid");
  }
  return { userId: parsed.userId };
}

export async function readSessionFromCookies() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    return await verifySessionToken(token);
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: AuthSessionPayload) {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_SESSION_COOKIE, await createSessionToken(payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
