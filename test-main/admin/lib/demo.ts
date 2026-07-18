import type { ActivityListRow } from "./activities";
import type { AdminUserRow } from "./admin-users";
import type { AssetRow } from "./assets";
import type { AuditLogListRow } from "./audit-logs";
import type { ContentCategoryOption, AdminContentRow } from "./content-dto";
import type { DashboardCounts } from "./dashboard";
import { resolveDatabaseRuntimeEnvironment } from "./db/environment";
import type { InquiryMetadataRow } from "./inquiries";
import type {
  ActivityKindRow,
  ClubRow,
  ContentCategoryRow,
  EmploymentTypeRow,
  JobCategoryRow,
  SpecialtyRow,
  UniversityRow,
} from "./master-data";
import type { JobListRow } from "./jobs";
import type { SyllabusPageListRow } from "./school";
import { AdminAuthError } from "./auth/types";

const now = "2026-07-01T12:00:00.000Z";
const yesterday = "2026-06-30T09:30:00.000Z";

export const DEMO_ADMIN_OWNER_ID = "00000000-0000-4000-8000-000000000001";
export const DEMO_ADMIN_EDITOR_ID = "00000000-0000-4000-8000-000000000002";
export const DEMO_CONTENT_PUBLISHED_ID = "00000000-0000-4000-8000-000000000011";
export const DEMO_CONTENT_DRAFT_ID = "00000000-0000-4000-8000-000000000012";
export const DEMO_ASSET_ID = "00000000-0000-4000-8000-000000000021";
export const DEMO_JOB_ID = "00000000-0000-4000-8000-000000000031";
export const DEMO_ACTIVITY_ID = "00000000-0000-4000-8000-000000000041";
export const DEMO_SYLLABUS_PAGE_ID = "00000000-0000-4000-8000-000000000051";
export const DEMO_INQUIRY_ID = "00000000-0000-4000-8000-000000000061";
export const DEMO_AUDIT_LOG_ID = "00000000-0000-4000-8000-000000000071";
export const DEMO_JOB_CATEGORY_ID = "00000000-0000-4000-8000-000000000081";
export const DEMO_EMPLOYMENT_TYPE_ID = "00000000-0000-4000-8000-000000000082";
export const DEMO_UNIVERSITY_ID = "00000000-0000-4000-8000-000000000083";
export const DEMO_CLUB_ID = "00000000-0000-4000-8000-000000000084";
export const DEMO_SPECIALTY_ID = "00000000-0000-4000-8000-000000000085";

export function isAdminDemoMode(): boolean {
  if (process.env.HUGMEID_ADMIN_DEMO_MODE !== "1") return false;
  try {
    if (resolveDatabaseRuntimeEnvironment().deployEnv === "local") return true;
  } catch {
    // Fall through to the explicit auth error below. A malformed runtime
    // environment must not silently enable or ignore demo identity.
  }
  throw new AdminAuthError("HUGMEID_ADMIN_DEMO_MODE must not be set outside local development", "demo_mode_not_allowed");
}

export const demoAdminIdentity = {
  adminId: DEMO_ADMIN_OWNER_ID,
  email: "owner@example.com",
  role: "owner" as const,
  isActive: true,
};

export const demoContents: AdminContentRow[] = [
  {
    id: DEMO_CONTENT_PUBLISHED_ID,
    slug: "student-life-guide",
    content_type: "guide",
    category: "school",
    title: "留学生向け 学校生活ガイド",
    dek: "履修、サークル、アルバイトを始める前に見る基本ガイド。",
    body_md: "# 学校生活ガイド\n\n履修登録と生活情報をまとめます。",
    hero_image_url: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1200",
    related_activity_id: null,
    related_job_id: null,
    published_at: yesterday,
    first_published_at: yesterday,
    approval_status: "approved",
    approval_requested_by_admin_id: DEMO_ADMIN_OWNER_ID,
    approval_requested_at: yesterday,
    approved_by_admin_id: DEMO_ADMIN_OWNER_ID,
    approved_at: yesterday,
    is_active: true,
    created_by_admin_id: DEMO_ADMIN_OWNER_ID,
    updated_by_admin_id: DEMO_ADMIN_OWNER_ID,
    created_at: yesterday,
    updated_at: now,
  },
  {
    id: DEMO_CONTENT_DRAFT_ID,
    slug: "first-part-time-job",
    content_type: "article",
    category: "jobs",
    title: "はじめてのアルバイト応募チェックリスト",
    dek: "応募前に確認したい勤務条件と連絡文面。",
    body_md: "# チェックリスト\n\n勤務時間、場所、応募条件を確認します。",
    hero_image_url: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=1200",
    related_activity_id: null,
    related_job_id: DEMO_JOB_ID,
    published_at: null,
    first_published_at: null,
    approval_status: "draft",
    approval_requested_by_admin_id: null,
    approval_requested_at: null,
    approved_by_admin_id: null,
    approved_at: null,
    is_active: true,
    created_by_admin_id: DEMO_ADMIN_OWNER_ID,
    updated_by_admin_id: DEMO_ADMIN_OWNER_ID,
    created_at: yesterday,
    updated_at: yesterday,
  },
];

export const demoContentCategories: ContentCategoryRow[] = [
  { code: "school", name: "学校生活", displayOrder: 10, isActive: true, createdAt: yesterday, updatedAt: now },
  { code: "jobs", name: "求人・キャリア", displayOrder: 20, isActive: true, createdAt: yesterday, updatedAt: now },
];

export const demoContentCategoryOptions: ContentCategoryOption[] = demoContentCategories.map((row) => ({
  code: row.code,
  name: row.name,
  display_order: row.displayOrder,
  is_active: row.isActive,
}));

export const demoAssets: AssetRow[] = [
  {
    id: DEMO_ASSET_ID,
    bucket: "demo-bucket",
    objectPath: "contents/demo-campus.jpg",
    publicUrl: demoContents[0].hero_image_url ?? "",
    contentType: "image/jpeg",
    byteSize: 182_000,
    checksum: "demo",
    uploadedByAdminId: DEMO_ADMIN_OWNER_ID,
    uploadedByEmail: "owner@example.com",
    createdAt: yesterday,
    deletedAt: null,
    purgedAt: null,
  },
];

export const demoJobs: JobListRow[] = [
  {
    id: DEMO_JOB_ID,
    title: "キャンパス近くのカフェスタッフ",
    location_pref: "Tokyo",
    company_name: "Hug Cafe",
    is_active: true,
    published_at: yesterday,
    updated_at: now,
    job_category_name: "接客",
    employment_type_name: "アルバイト",
  },
];

export const demoActivities: ActivityListRow[] = [
  {
    id: DEMO_ACTIVITY_ID,
    title: "留学生キャリア相談会",
    host_name: "Hugmeid",
    action_type: "register",
    location_pref: "Tokyo",
    deadline_at: "2026-07-15T10:00:00.000Z",
    is_active: true,
    published_at: yesterday,
    updated_at: now,
    kind_name: "イベント",
  },
];

export const demoSyllabusPages: SyllabusPageListRow[] = [
  {
    id: DEMO_SYLLABUS_PAGE_ID,
    academic_year: 2026,
    term_number: 1,
    is_active: true,
    is_manual_override: false,
    updated_at: now,
    university_name: "Hugmeid Demo University",
  },
];

export const demoInquiries: InquiryMetadataRow[] = [
  {
    id: DEMO_INQUIRY_ID,
    created_at: now,
    intent: "job",
    status: "open",
    related_title: "キャンパス近くのカフェスタッフ",
    related_type: "job",
  },
];

export const demoAdminUsers: AdminUserRow[] = [
  {
    id: DEMO_ADMIN_OWNER_ID,
    email: "owner@example.com",
    role: "owner",
    isActive: true,
    createdAt: yesterday,
    updatedAt: now,
    createdByAdminId: null,
  },
  {
    id: DEMO_ADMIN_EDITOR_ID,
    email: "editor@example.com",
    role: "editor",
    isActive: true,
    createdAt: yesterday,
    updatedAt: now,
    createdByAdminId: DEMO_ADMIN_OWNER_ID,
  },
];

export const demoAuditLogs: AuditLogListRow[] = [
  {
    id: DEMO_AUDIT_LOG_ID,
    actor_admin_id: DEMO_ADMIN_OWNER_ID,
    actor_email: "owner@example.com",
    action: "content.publish",
    resource_type: "contents",
    resource_id: DEMO_CONTENT_PUBLISHED_ID,
    created_at: now,
  },
];

export const demoActivityKinds: ActivityKindRow[] = [
  { code: "event", name: "イベント", displayOrder: 10, createdAt: yesterday, updatedAt: now },
];

export const demoJobCategories: JobCategoryRow[] = [
  { id: DEMO_JOB_CATEGORY_ID, code: "service", name: "接客", createdAt: yesterday, updatedAt: now },
];

export const demoEmploymentTypes: EmploymentTypeRow[] = [
  { id: DEMO_EMPLOYMENT_TYPE_ID, code: "part_time", name: "アルバイト", createdAt: yesterday, updatedAt: now },
];

export const demoUniversities: UniversityRow[] = [
  {
    id: DEMO_UNIVERSITY_ID,
    name: "Hugmeid Demo University",
    regionCode: "jp-kanto",
    prefecture: "Tokyo",
    city: "Shibuya",
    isActive: true,
    createdAt: yesterday,
    updatedAt: now,
  },
];

export const demoClubs: ClubRow[] = [
  { id: DEMO_CLUB_ID, name: "国際交流サークル", isActive: true, createdAt: yesterday, updatedAt: now },
];

export const demoSpecialties: SpecialtyRow[] = [
  { id: DEMO_SPECIALTY_ID, name: "情報科学", isActive: true, createdAt: yesterday, updatedAt: now },
];

export function demoDashboardData(): DashboardCounts {
  return {
    contents: { total: demoContents.length, draft: 1, review: 0, approved: 0, scheduled: 0, published: 1, deactivated: 0 },
    inquiries: { open: 1, inProgress: 0, closed: 0 },
    assets: { total: demoAssets.length, deleted: 0 },
    adminUsers: { activeOwners: 1, activeEditors: 1, inactiveTotal: 0 },
    jobs: { total: demoJobs.length },
    activities: { total: demoActivities.length },
    pendingCacheRetries: [],
  };
}
