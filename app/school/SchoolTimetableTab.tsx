"use client";

/**
 * SchoolTimetableTab (v1.2 / Step 2)
 *
 * 時間割タブのプレゼンター。
 *  - 旧 kakunin のリッチなカレンダー UI を再現
 *  - データ取得・状態管理は親 (SchoolWorkspaceClient) に委譲
 *  - 上部に「YYYY年MM月 第○週」ナビ
 *  - 日付ヘッダーの「今日」をオレンジ丸でハイライト
 *  - 各セルに未完了タスク (アンバードット) インジケータ
 *  - 下部にカテゴリ色凡例 + 「課題あり」凡例
 */

import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

const DAYS = ["月", "火", "水", "木", "金"];
const ROW_PERIODS = ["1", "2", "3", "4", "5", "6", "special"];

/** 日曜始まりの言語化を月曜始まりに固定して 5 日分の Date を返す */
function getWeekDates(baseDate: Date): Date[] {
  const d = new Date(baseDate);
  const dayOfWeek = d.getDay();
  const diffToMonday = d.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diffToMonday));
  return Array.from({ length: 5 }).map((_, i) => {
    const dd = new Date(monday);
    dd.setDate(monday.getDate() + i);
    return dd;
  });
}

function formatYYYYMMDD(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** TimetableClassDto に表示用 metadata を足した行型 */
export type TimetableClassRow = {
  id: string;
  classId: string;
  title: string;
  category: string;
  day: string;
  date: string;
  period: string;
  room: string;
  professor: string;
  timeStart: string;
  timeEnd: string;
  timeDisplay: string;
  style: { border: string; bg: string; text: string };
};

export type SchoolTimetableTabProps = {
  currentDate: Date;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  classes: TimetableClassRow[];
  classesWithPendingTasks: Set<string>;
  loading: boolean;
  isSyncing?: boolean;
  onSelectClass: (classRow: TimetableClassRow) => void;
};

export function SchoolTimetableTab({
  currentDate,
  onPrevWeek,
  onNextWeek,
  classes,
  classesWithPendingTasks,
  loading,
  onSelectClass,
}: SchoolTimetableTabProps) {
  const weekDates = getWeekDates(new Date(currentDate));
  const firstDayOfMonth =
    new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay() || 7;
  const weekNumber = Math.ceil((currentDate.getDate() + firstDayOfMonth - 1) / 7);

  return (
    <div className="space-y-4">
      {/* 週ナビ */}
      <div className="flex items-center justify-between px-2 mb-2">
        <button
          type="button"
          onClick={onPrevWeek}
          aria-label="前の週"
          className="p-1"
        >
          <ChevronLeft size={20} className="text-gray-400 hover:text-gray-700" />
        </button>
        <span className="font-bold text-gray-800 text-sm">
          {currentDate.getFullYear()}年{currentDate.getMonth() + 1}月 第{weekNumber}週
        </span>
        <button
          type="button"
          onClick={onNextWeek}
          aria-label="次の週"
          className="p-1"
        >
          <ChevronRight size={20} className="text-gray-400 hover:text-gray-700" />
        </button>
      </div>

      {/* カレンダー */}
      <div className="bg-white">
        {/* 日付ヘッダー */}
        <div className="grid grid-cols-[24px_1fr_1fr_1fr_1fr_1fr] gap-1 mb-2">
          <div></div>
          {weekDates.map((date, i) => {
            const isToday = formatYYYYMMDD(date) === formatYYYYMMDD(new Date());
            return (
              <div key={i} className="text-center flex flex-col items-center">
                {isToday ? (
                  <>
                    <span className="bg-orange-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">
                      {date.getDate()}
                    </span>
                    <span className="text-orange-500 text-[10px] mt-0.5 font-bold">
                      {DAYS[i]}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-gray-800 text-xs font-bold h-6 flex items-center justify-center">
                      {date.getDate()}
                    </span>
                    <span className="text-gray-500 text-[10px] mt-0.5">{DAYS[i]}</span>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* グリッド本体 */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-orange-500" size={30} />
          </div>
        ) : (
          ROW_PERIODS.map((period) => (
            <div
              key={period}
              className="grid grid-cols-[24px_1fr_1fr_1fr_1fr_1fr] gap-1 mb-1"
            >
              <div className="flex flex-col items-center justify-center text-[10px] text-gray-400">
                <span className="font-bold text-gray-500">
                  {period === "special" ? "特" : period}
                </span>
                <span className="scale-75">限</span>
              </div>
              {weekDates.map((date, i) => {
                const targetDateStr = formatYYYYMMDD(date);
                const dayStr = DAYS[i];

                const matched = classes.filter((c) => c.period === period);
                const cell =
                  matched.find((c) => c.date === targetDateStr) ||
                  matched.find((c) => c.day === dayStr);

                if (!cell) {
                  return (
                    <div
                      key={i}
                      className="border border-gray-100 rounded-md bg-gray-50/30 min-h-[70px]"
                    />
                  );
                }

                const hasPending = classesWithPendingTasks.has(cell.classId);

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onSelectClass(cell)}
                    className={`relative border rounded-md p-1.5 min-h-[70px] flex flex-col cursor-pointer hover:opacity-80 transition-opacity text-left ${cell.style.bg} ${cell.style.border} ${cell.style.text}`}
                  >
                    <span className="font-bold text-[10px] leading-tight whitespace-pre-line tracking-tight">
                      {cell.title}
                    </span>
                    {cell.room && (
                      <span className="text-[8px] mt-1 opacity-70 leading-tight block">
                        {cell.room}
                      </span>
                    )}

                    {hasPending && (
                      <div className="absolute bottom-1.5 left-1.5 flex gap-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ))
        )}
      </div>

      {/* 凡例 */}
      <div className="flex flex-wrap gap-x-3 gap-y-2 text-[9px] mt-6 px-2 justify-center text-gray-600">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 border border-orange-200 bg-orange-50" />
          形態系 / 病理
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 border border-blue-400 bg-blue-50" />
          機能系
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 border border-emerald-200 bg-emerald-50" />
          生化学
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 border border-teal-200 bg-teal-50" />
          臨床
        </span>
        <span className="flex items-center gap-1 ml-2">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          課題あり
        </span>
      </div>
    </div>
  );
}
