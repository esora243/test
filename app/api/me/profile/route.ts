import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/auth/session";
import { ProfileValidationError, validateUpdateProfileRequest } from "@/lib/profile";
import { updateProfileForSession } from "@/lib/users";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
  }

  try {
    const body = await request.json();
    const profileRequest = validateUpdateProfileRequest(body);
    const me = await updateProfileForSession(session, profileRequest);
    if (!me) {
      return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Login is required" } }, { status: 401 });
    }
    return NextResponse.json({ ok: true, item: me });
  } catch (error) {
    if (error instanceof ProfileValidationError) {
      return NextResponse.json(
        { ok: false, error: { code: "validation_error", message: error.issues.join(", ") } },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { ok: false, error: { code: "internal_error", message: "Failed to update profile" } },
      { status: 500 },
    );
  }
}
