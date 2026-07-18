import { normalizeEmailAddress, normalizeExternalHttpsUrl, normalizeSiteUrl } from "@/lib/security/url";

export const siteConfig = {
  // kakunin 移植: ヘッダーにはサイト名/タグラインを表示しない。
  // 値は metadata.siteName 等でのみ参照する。
  name: process.env.NEXT_PUBLIC_APP_NAME || "Hugmeid",
  description: process.env.NEXT_PUBLIC_APP_DESCRIPTION || "医学生向けプラットフォーム",
  siteUrl: normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL) || "https://hugmeid.example",
  lineLoginUrl: normalizeExternalHttpsUrl(process.env.NEXT_PUBLIC_LINE_LOGIN_URL) || "",
  defaultApplyUrl: normalizeExternalHttpsUrl(process.env.NEXT_PUBLIC_DEFAULT_APPLY_URL) || "",
  syllabusUrl: normalizeExternalHttpsUrl(process.env.NEXT_PUBLIC_SYLLABUS_URL) || "",
  contactEmail: normalizeEmailAddress(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
};
