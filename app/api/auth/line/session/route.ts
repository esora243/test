import { NextResponse } from "next/server";
import { LineTokenVerifyError, verifyLineIdToken } from "@/lib/auth/line";
import { LoginUserRejectedError } from "@/lib/auth/line-session";
import { clearSessionCookie, setSessionCookie, SessionError } from "@/lib/auth/session";
import { upsertUserByLineUid } from "@/lib/users";

export const dynamic = "force-dynamic";

function canUseDevMockAuth() {
  return process.env.NODE_ENV !== "production" && process.env.HUGMEID_DEV_MOCK_AUTH === "true";
}

function logLineVerifyFailure(error: LineTokenVerifyError) {
  if (error.upstreamStatus || error.lineRequestId) {
    console.warn("LINE ID token verification failed", {
      code: error.code,
      upstreamStatus: error.upstreamStatus,
      lineRequestId: error.lineRequestId,
    });
  }
}

function lineVerifyClientMessage(error: LineTokenVerifyError) {
  if (error.code === "line_verify_rate_limited") return "LINE authentication is rate limited";
  if (error.code === "line_verify_unavailable" || error.code === "line_channel_id_missing") {
    return "LINE authentication is temporarily unavailable";
  }
  return "LINE authentication failed";
}

function lineVerifyClientCode(error: LineTokenVerifyError) {
  if (error.code === "line_verify_rate_limited") return "line_verify_rate_limited";
  if (error.code === "line_verify_unavailable" || error.code === "line_channel_id_missing") return "line_verify_unavailable";
  return "line_token_invalid";
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: { code: "validation_error", message: "Invalid JSON body" } }, { status: 400 });
  }

  const idToken = body && typeof body === "object" ? (body as { idToken?: unknown }).idToken : null;
  if (typeof idToken !== "string" || !idToken) {
    return NextResponse.json({ ok: false, error: { code: "validation_error", message: "idToken is required" } }, { status: 400 });
  }

  try {
    const lineUid =
      canUseDevMockAuth() && idToken === "__HUGMEID_DEV_MOCK_ID_TOKEN__"
        ? "dev-line-uid"
        : (await verifyLineIdToken({ idToken })).lineUid;
    const me = await upsertUserByLineUid(lineUid);
    await setSessionCookie({ userId: me.id });
    return NextResponse.json({ ok: true, item: me });
  } catch (error) {
    if (error instanceof LineTokenVerifyError) {
      logLineVerifyFailure(error);
      return NextResponse.json(
        { ok: false, error: { code: lineVerifyClientCode(error), message: lineVerifyClientMessage(error) } },
        { status: error.httpStatus },
      );
    }
    if (error instanceof LoginUserRejectedError) {
      await clearSessionCookie();
      return NextResponse.json(
        { ok: false, error: { code: "login_unavailable", message: "Login is not available" } },
        { status: error.httpStatus },
      );
    }
    if (error instanceof SessionError) {
      return NextResponse.json(
        { ok: false, error: { code: "session_unavailable", message: "Login session is temporarily unavailable" } },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { ok: false, error: { code: "internal_error", message: "LINE session creation failed" } },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
