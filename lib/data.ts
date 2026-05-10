import type {
  Job,
  FAQ,
  StudyAbroadProgram,
  StudentGroup,
  Article,
  Sponsor,
  Campaign,
} from "./types";

// ===== 本番投入用データ =====
// ダミーデータは削除済みです。
// 運用時は以下の配列へ実データを投入してください。

export const allJobs: Job[] = [];

export const allFaqs: FAQ[] = [];
export const faqCategories = ["すべて"];

export const studentGroups: StudentGroup[] = [];
export const studyAbroadPrograms: StudyAbroadProgram[] = [];
export const activityArticles: Article[] = [];
export const schoolArticles: Article[] = [];
export const allCampaigns: Campaign[] = [];
export const allSponsors: Sponsor[] = [];
