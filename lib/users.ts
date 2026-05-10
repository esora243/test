import "server-only";

import type { AuthSessionPayload, MeDto, ProfileOptionsDto, UpdateProfileRequest } from "@/lib/auth/types";
import { assertLoginUserCanReceiveSession } from "@/lib/auth/line-session";
import { createDefaultProfileOptions, normalizeUpdateProfileRequestForOptions } from "@/lib/profile";
import { createUpdateProfileRpcRequest } from "@/lib/profile-save";
import { SupabaseConfigError, supabaseAdminRestFetch } from "@/lib/supabase/rest";

type Relation = { id: string; name: string } | null;

type UserRow = {
  id: string;
  line_uid: string;
  gender: string | null;
  university_id: string | null;
  graduation_year: number | null;
  is_profile_complete: boolean;
  consent_marketing_at: string | null;
  line_friend_status: "active" | "unsubscribed" | "unknown";
  push_enabled: boolean;
  deactivated_at: string | null;
  universities?: Relation;
  user_club_memberships?: Array<{ clubs: Relation }>;
  user_desired_specialties?: Array<{ specialties: Relation }>;
};

const USER_SELECT = [
  "id",
  "line_uid",
  "gender",
  "university_id",
  "graduation_year",
  "is_profile_complete",
  "consent_marketing_at",
  "line_friend_status",
  "push_enabled",
  "deactivated_at",
  "universities(id,name)",
  "user_club_memberships(clubs(id,name))",
  "user_desired_specialties(specialties(id,name))",
].join(",");

const devUsers = new Map<string, UserRow>();

function allowDevMock() {
  return process.env.NODE_ENV !== "production" && process.env.HUGMEID_DEV_MOCK_AUTH === "true";
}

function requireRealRepository(error: unknown): never {
  if (allowDevMock() && error instanceof SupabaseConfigError) {
    throw error;
  }
  throw error;
}

function maskLineUid(lineUid: string) {
  if (lineUid.length <= 6) return "***";
  return `${lineUid.slice(0, 2)}***${lineUid.slice(-4)}`;
}

function mapUserToMe(row: UserRow): MeDto {
  return {
    id: row.id,
    lineUidMasked: maskLineUid(row.line_uid),
    gender: row.gender,
    university: row.universities ?? null,
    graduationYear: row.graduation_year,
    isProfileComplete: row.is_profile_complete,
    consentMarketingAt: row.consent_marketing_at,
    lineFriendStatus: row.line_friend_status,
    pushEnabled: row.push_enabled,
    clubs: (row.user_club_memberships ?? []).map((item) => item.clubs).filter((item): item is NonNullable<Relation> => Boolean(item)),
    desiredSpecialty: row.user_desired_specialties?.[0]?.specialties ?? null,
  };
}

function createDevUser(lineUid: string): UserRow {
  const user: UserRow = {
    id: `dev-user-${Buffer.from(lineUid).toString("base64url").slice(0, 12)}`,
    line_uid: lineUid,
    gender: null,
    university_id: null,
    graduation_year: null,
    is_profile_complete: false,
    consent_marketing_at: null,
    line_friend_status: "unknown",
    push_enabled: false,
    deactivated_at: null,
    universities: null,
    user_club_memberships: [],
    user_desired_specialties: [],
  };
  devUsers.set(user.id, user);
  return user;
}

async function fetchUserById(userId: string) {
  const params = new URLSearchParams({ select: USER_SELECT, id: `eq.${userId}`, limit: "1" });
  const rows = await supabaseAdminRestFetch<UserRow[]>({ path: `users?${params.toString()}` });
  return rows[0] ?? null;
}

async function fetchUserByLineUid(lineUid: string) {
  const params = new URLSearchParams({ select: USER_SELECT, line_uid: `eq.${lineUid}`, limit: "1" });
  const rows = await supabaseAdminRestFetch<UserRow[]>({ path: `users?${params.toString()}` });
  return rows[0] ?? null;
}

export async function upsertUserByLineUid(lineUid: string): Promise<MeDto> {
  if (allowDevMock()) {
    const existing = Array.from(devUsers.values()).find((user) => user.line_uid === lineUid) ?? createDevUser(lineUid);
    assertLoginUserCanReceiveSession(existing);
    return mapUserToMe(existing);
  }

  try {
    const existing = await fetchUserByLineUid(lineUid);
    if (existing) {
      assertLoginUserCanReceiveSession(existing);
      return mapUserToMe(existing);
    }

    const params = new URLSearchParams({ on_conflict: "line_uid", select: USER_SELECT });
    const rows = await supabaseAdminRestFetch<UserRow[]>({
      path: `users?${params.toString()}`,
      init: {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Prefer: "resolution=merge-duplicates,return=representation",
        },
        body: JSON.stringify({ line_uid: lineUid, line_login_provider: "line_liff" }),
      },
    });
    const user = rows[0];
    if (!user) {
      throw new Error("LINE user upsert returned no user");
    }
    assertLoginUserCanReceiveSession(user);
    return mapUserToMe(user);
  } catch (error) {
    return requireRealRepository(error);
  }
}

export async function getMeForSession(session: AuthSessionPayload): Promise<MeDto | null> {
  if (allowDevMock()) {
    const user = devUsers.get(session.userId);
    return user ? mapUserToMe(user) : null;
  }

  try {
    const user = await fetchUserById(session.userId);
    if (!user || user.deactivated_at) return null;
    return mapUserToMe(user);
  } catch (error) {
    return requireRealRepository(error);
  }
}

async function fetchRelations(path: string) {
  return supabaseAdminRestFetch<Array<{ id: string; name: string }>>({ path });
}

export async function getProfileOptions(): Promise<ProfileOptionsDto> {
  if (allowDevMock()) return createDefaultProfileOptions();

  try {
    const [universities, clubs, specialties] = await Promise.all([
      fetchRelations("universities?select=id,name&is_active=eq.true&order=name.asc"),
      fetchRelations("clubs?select=id,name&is_active=eq.true&order=name.asc"),
      fetchRelations("specialties?select=id,name&is_active=eq.true&order=name.asc"),
    ]);
    return {
      ...createDefaultProfileOptions(),
      universities,
      clubs,
      specialties,
    };
  } catch (error) {
    return requireRealRepository(error);
  }
}

export async function updateProfileForSession(session: AuthSessionPayload, request: UpdateProfileRequest): Promise<MeDto | null> {
  if (allowDevMock()) {
    const options = createDefaultProfileOptions();
    const normalized = normalizeUpdateProfileRequestForOptions(request, options);
    const user = devUsers.get(session.userId);
    if (!user) return null;
    if (user.deactivated_at) return null;
    user.gender = normalized.gender;
    user.university_id = normalized.universityId;
    user.graduation_year = normalized.graduationYear;
    user.is_profile_complete = Boolean(normalized.universityId && normalized.graduationYear);
    user.consent_marketing_at = normalized.consentMarketing ? new Date().toISOString() : null;
    user.push_enabled = normalized.pushEnabled;
    user.universities = options.universities.find((item) => item.id === normalized.universityId) ?? null;
    user.user_club_memberships = normalized.clubIds.map((id) => ({ clubs: options.clubs.find((item) => item.id === id) ?? null }));
    user.user_desired_specialties = normalized.desiredSpecialtyId
      ? [{ specialties: options.specialties.find((item) => item.id === normalized.desiredSpecialtyId) ?? null }]
      : [];
    return mapUserToMe(user);
  }

  try {
    const existing = await fetchUserById(session.userId);
    if (!existing || existing.deactivated_at) return null;
    const normalized = normalizeUpdateProfileRequestForOptions(request, await getProfileOptions());
    await supabaseAdminRestFetch<unknown>(createUpdateProfileRpcRequest(session.userId, normalized));

    const updated = await fetchUserById(session.userId);
    return updated ? mapUserToMe(updated) : null;
  } catch (error) {
    return requireRealRepository(error);
  }
}
