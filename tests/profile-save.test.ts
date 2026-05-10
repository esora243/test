import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { createUpdateProfileRpcRequest } from "../lib/profile-save";

test("profile save builds one RPC write request", () => {
  const request = createUpdateProfileRpcRequest("user-1", {
    gender: "回答しない",
    universityId: "university-1",
    graduationYear: 2028,
    clubIds: ["club-1"],
    desiredSpecialtyId: "specialty-1",
    consentMarketing: true,
    pushEnabled: false,
  });

  assert.equal(request.path, "rpc/update_liff_profile");
  assert.equal(request.init.method, "POST");
  assert.equal((request.init.headers as Record<string, string>).Prefer, "return=minimal");
  assert.deepEqual(JSON.parse(String(request.init.body)), {
    p_user_id: "user-1",
    p_gender: "回答しない",
    p_university_id: "university-1",
    p_graduation_year: 2028,
    p_club_ids: ["club-1"],
    p_desired_specialty_id: "specialty-1",
    p_consent_marketing: true,
    p_push_enabled: false,
  });
});

test("profile RPC migration serializes user updates and replaces relations transactionally", () => {
  const migration = readFileSync(
    join(process.cwd(), "supabase/migrations/20260505000000_update_liff_profile_rpc.sql"),
    "utf8",
  );

  assert.match(migration, /create or replace function public\.update_liff_profile/);
  assert.match(migration, /for update/i);
  assert.match(migration, /delete from public\.user_club_memberships/i);
  assert.match(migration, /insert into public\.user_club_memberships/i);
  assert.match(migration, /delete from public\.user_desired_specialties/i);
  assert.match(migration, /insert into public\.user_desired_specialties/i);
});
