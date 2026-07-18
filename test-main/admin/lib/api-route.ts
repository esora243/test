import "server-only";

import { NextResponse } from "next/server";
import { accessSourceFromRequest } from "./auth/access";
import { resolveAdminIdentity } from "./auth/admin-session";
import { AdminAuthError } from "./auth/types";
import type { AdminIdentity, AdminRole } from "./auth/types";
import { DatabaseConfigError } from "./db/postgres";
import { HttpError } from "./errors";

export type AdminApiHandler<T> = (identity: AdminIdentity, request: Request) => Promise<T>;

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status, headers: NO_STORE_HEADERS });
}

/**
 * Wraps an admin API route handler with app-level Google OAuth session
 * verification, admin_users lookup + is_active check, optional role gate, and
 * a forced no-store response. Missing/invalid identity returns 403 before any
 * admin data access.
 */
export function adminApiRoute<T>(
  requiredRole: AdminRole | "any",
  handler: AdminApiHandler<T>,
): (request: Request) => Promise<Response> {
  return async (request: Request) => {
    let identity: AdminIdentity | null;
    try {
      identity = await resolveAdminIdentity(accessSourceFromRequest(request));
    } catch (error) {
      if (error instanceof AdminAuthError) {
        return errorResponse(error.code, "Admin identity could not be verified", 403);
      }
      throw error;
    }

    if (!identity) return errorResponse("unauthenticated", "No verified admin identity", 403);
    if (requiredRole === "owner" && identity.role !== "owner") {
      return errorResponse("forbidden", "This action is owner-only", 403);
    }

    try {
      const body = await handler(identity, request);
      return NextResponse.json(body, { status: 200, headers: NO_STORE_HEADERS });
    } catch (error) {
      if (error instanceof HttpError) {
        return errorResponse(error.code, error.message, error.status);
      }
      if (error instanceof DatabaseConfigError) {
        return errorResponse("database_unavailable", "Database is not available", 503);
      }
      console.error("admin api route error", error);
      return errorResponse("internal_error", "Unexpected server error", 500);
    }
  };
}
