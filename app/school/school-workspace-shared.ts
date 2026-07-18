import type { TimetableClassDto, TimetableDay, TimetableGridDto } from "@/lib/timetable-dto";

export type SchoolWorkspaceTab = "timetable" | "syllabus";
export type SchoolWorkspaceView = "main" | "detail";
export type SchoolClassSource = "personal" | "shared";
export const DAY_ACCENTS: Record<TimetableDay, string> = {
  月: "border-brand-100 bg-brand-50 text-brand-700",
  火: "border-brand-200 bg-brand-100 text-brand-700",
  水: "border-brand-100 bg-brand-50 text-brand-600",
  木: "border-brand-200 bg-brand-100 text-brand-700",
  金: "border-brand-100 bg-brand-50 text-brand-600",
  土: "border-gray-100 bg-gray-50 text-gray-900",
  日: "border-gray-100 bg-gray-50 text-gray-900",
};

export function emptyTimetableGrid(): TimetableGridDto {
  return { 月: {}, 火: {}, 水: {}, 木: {}, 金: {}, 土: {}, 日: {} };
}

export function formatClassTime(item: TimetableClassDto) {
  if (!item.startsAt || !item.endsAt) return `${item.period}限`;
  return `${item.period}限 ${item.startsAt}-${item.endsAt}`;
}

// ==========================================
// ▼ 追加：時間割UI用のステータス・スタイル・日付計算 ▼
// ==========================================

export const STATUS_DOTS = [
  { key: "assignment", label: "課題", className: "bg-blue-500" },
  { key: "quiz", label: "小テスト", className: "bg-red-500" },
  { key: "exam", label: "試験", className: "bg-purple-500" },
] as const;

export const SUBJECT_CATEGORY_STYLES = {
  anatomy: {
    label: "解剖・組織",
    bg: "bg-red-50/50",
    border: "border-red-100",
    text: "text-red-900",
    dot: "bg-red-400",
  },
  physiology: {
    label: "生理・薬理",
    bg: "bg-blue-50/50",
    border: "border-blue-100",
    text: "text-blue-900",
    dot: "bg-blue-400",
  },
  biochem: {
    label: "生化・遺伝",
    bg: "bg-brand-50/50",
    border: "border-brand-100",
    text: "text-brand-700",
    dot: "bg-brand-500",
  },
  pathology: {
    label: "病理・免疫",
    bg: "bg-purple-50/50",
    border: "border-purple-100",
    text: "text-purple-900",
    dot: "bg-purple-400",
  },
  clinical: {
    label: "臨床・公衆",
    bg: "bg-emerald-50/50",
    border: "border-emerald-100",
    text: "text-emerald-900",
    dot: "bg-emerald-400",
  },
  other: {
    label: "その他",
    bg: "bg-gray-50/50",
    border: "border-gray-200",
    text: "text-gray-800",
    dot: "bg-gray-400",
  },
} as const;

export function classifySubject(title: string): keyof typeof SUBJECT_CATEGORY_STYLES {
  if (/解剖|組織|発生|肉眼/i.test(title)) return "anatomy";
  if (/生理|薬理|神経/i.test(title)) return "physiology";
  if (/生化|分子|遺伝/i.test(title)) return "biochem";
  if (/病理|免疫|微生物|感染/i.test(title)) return "pathology";
  if (/内科|外科|公衆衛生|法医|臨床/i.test(title)) return "clinical";
  return "other";
}

// カレンダーの「〇月〇日の週」ラベルを生成する関数
export function formatWeekLabel(date: Date): string {
  return `${date.getMonth() + 1}月${date.getDate()}日の週`;
}

const jsDayToTimetableDay: TimetableDay[] = ["日", "月", "火", "水", "木", "金", "土"];

const japanDateTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Tokyo",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const weekdayToTimetableDay: Record<string, TimetableDay> = {
  Sun: "日", Mon: "月", Tue: "火", Wed: "水", Thu: "木", Fri: "金", Sat: "土",
};

function classStartMinutes(item: TimetableClassDto) {
  const match = item.startsAt?.match(/^(\d{1,2}):(\d{2})/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : 8 * 60 + item.period * 60;
}

export function findNextTimetableClass(grid: TimetableGridDto, now: Date): TimetableClassDto | null {
  const parts = Object.fromEntries(japanDateTime.formatToParts(now).map(({ type, value }) => [type, value]));
  const today = weekdayToTimetableDay[parts.weekday];
  const todayIndex = jsDayToTimetableDay.indexOf(today);
  const nowMinutes = Number(parts.hour) * 60 + Number(parts.minute);
  const candidates: Array<{ offset: number; start: number; item: TimetableClassDto }> = [];
  for (const [day, periods] of Object.entries(grid) as Array<[TimetableDay, Record<number, TimetableClassDto>]>) {
    const dayIndex = jsDayToTimetableDay.indexOf(day);
    const offset = (dayIndex - todayIndex + 7) % 7;
    for (const item of Object.values(periods)) {
      const start = classStartMinutes(item);
      if (offset === 0 && start < nowMinutes) continue;
      candidates.push({ offset, start, item });
    }
  }
  candidates.sort((a, b) => a.offset - b.offset || a.start - b.start);
  return candidates[0]?.item ?? null;
}

// 基準日からその週の各曜日の日付を計算する関数
export function getWeekDates(referenceDate: Date, days: TimetableDay[]): Record<string, Date> {
  const result: Record<string, Date> = {};
  const base = new Date(referenceDate);
  const dayOfWeek = base.getDay(); // 0: 日曜, 1: 月曜, ...
  
  // 月曜日を週の始まりとして計算
  const diff = base.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
  const monday = new Date(base.setDate(diff));

  const dayMap: Record<TimetableDay, number> = { "月": 0, "火": 1, "水": 2, "木": 3, "金": 4, "土": 5, "日": 6 };
  
  days.forEach((d) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + dayMap[d]);
    result[d] = date;
  });
  
  return result;
}
