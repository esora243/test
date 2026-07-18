export type AdminRole = "owner" | "editor";

export type AdminIdentity = {
  adminId: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
};

export class AdminAuthError extends Error {
  readonly code:
    | "config_missing"
    | "email_unverified"
    | "demo_mode_not_allowed"
    | "session_invalid"
    | "local_bypass_not_allowed";

  constructor(message: string, code: AdminAuthError["code"]) {
    super(message);
    this.name = "AdminAuthError";
    this.code = code;
  }
}
