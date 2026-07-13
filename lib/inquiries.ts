import "server-only";

import type { AuthSessionPayload } from "./auth/types";
import { invalidRequestResult, unauthorizedResult, type ApiJsonResult } from "./api-results";
import { dbQuery } from "./db/postgres";

const inquiryIntents = new Set(["job", "activity", "content", "school_career", "sponsor_partner", "problem_report", "other"]);

type InquiryRequestBody = {
  intent?: unknown;
  message?: unknown;
  jobId?: unknown;
  activityId?: unknown;
  contentId?: unknown;
};

function optionalString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

async function sessionHasActiveUser(session: AuthSessionPayload) {
  const { rows } = await dbQuery<{ id: string }>(
    `
      select id::text
      from users
      where id = $1
        and deactivated_at is null
      limit 1
    `,
    [session.userId],
  );
  return rows.length > 0;
}

export async function createInquiryJson(session: AuthSessionPayload, body: unknown): Promise<ApiJsonResult> {
  if (!body || typeof body !== "object") return invalidRequestResult("問い合わせ内容を入力してください");
  const requestBody = body as InquiryRequestBody;
  const intent = optionalString(requestBody.intent);
  const message = optionalString(requestBody.message);
  const jobId = optionalString(requestBody.jobId);
  const activityId = optionalString(requestBody.activityId);
  const contentId = optionalString(requestBody.contentId);

  if (!intent || !inquiryIntents.has(intent)) return invalidRequestResult("問い合わせ種別を選択してください");
  if (!message) return invalidRequestResult("問い合わせ内容を入力してください");
  if (message.length > 4000) return invalidRequestResult("問い合わせ内容は4000文字以内で入力してください");
  if (!(await sessionHasActiveUser(session))) return unauthorizedResult();

  const { rows } = await dbQuery<{ id: string; created_at: string }>(
    `
      insert into inquiries (user_id, intent, job_id, activity_id, content_id, message)
      values ($1, $2, $3, $4, $5, $6)
      returning id::text, created_at::text
    `,
    [session.userId, intent, jobId, activityId, contentId, message],
  );

  return { body: { ok: true, item: { id: rows[0]?.id ?? null, createdAt: rows[0]?.created_at ?? null } } };
}
