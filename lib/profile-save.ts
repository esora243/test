import type { NormalizedUpdateProfileRequest } from "@/lib/profile";

type UpdateProfileRpcPayload = {
  p_user_id: string;
  p_gender: string | null;
  p_university_id: string;
  p_graduation_year: number;
  p_club_ids: string[];
  p_desired_specialty_id: string | null;
  p_consent_marketing: boolean;
  p_push_enabled: boolean;
};

function createUpdateProfileRpcPayload(
  userId: string,
  request: NormalizedUpdateProfileRequest,
): UpdateProfileRpcPayload {
  return {
    p_user_id: userId,
    p_gender: request.gender,
    p_university_id: request.universityId,
    p_graduation_year: request.graduationYear,
    p_club_ids: request.clubIds,
    p_desired_specialty_id: request.desiredSpecialtyId,
    p_consent_marketing: request.consentMarketing,
    p_push_enabled: request.pushEnabled,
  };
}

export function createUpdateProfileRpcRequest(userId: string, request: NormalizedUpdateProfileRequest) {
  return {
    path: "rpc/update_liff_profile",
    init: {
      method: "POST",
      headers: { "content-type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(createUpdateProfileRpcPayload(userId, request)),
    } satisfies RequestInit,
  };
}
