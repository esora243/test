"use client";

/**
 * SchoolWorkspaceClient (v1.2 / Step 1)
 *
 * 学校ワークスペースのコンテナ。
 *  - SWR でマイ時間割 / 学校記事 / 学校キャンペーンを取得 (15 秒ポーリング)
 *  - 選択クラス変更時に、そのクラスのタスク / メモ / タグ / リソースを追加取得
 *  - 子プレゼンター (SchoolTimetableTab / SchoolSyllabusTab / SchoolArticlesTab /
 *    SchoolClassDetailView / SchoolArticleDetailView) に Props で渡す
 *  - 状態更新は必ず Next.js API ルート経由 (Direct DB Access 禁止)
 */

import { useCallback, useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { Loader2, Menu, Plus, RefreshCcw } from "lucide-react";
import { toast } from "sonner";
import type {
  TimetableClassDto,
  UserTimetableEntryDto,
  UserTimetableResponse,
} from "@/lib/timetable-dto";
import type {
  ClassMemoDto,
  ClassResourceDto,
  ClassTagDto,
  ClassTaskDto,
} from "@/lib/class-detail-dto";
import type { Article, Campaign } from "@/lib/types";
import { SchoolTimetableTab, type TimetableClassRow } from "./SchoolTimetableTab";
import { SchoolSyllabusTab } from "./SchoolSyllabusTab";
import { SchoolArticlesTab, type SchoolArticleRow } from "./SchoolArticlesTab";
import { SchoolClassDetailView } from "./SchoolClassDetailView";
import { SchoolArticleDetailView } from "./SchoolArticleDetailView";

// ===== fetchers =====
async function jsonFetcher<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store", credentials: "include" });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`fetch ${url} failed: ${res.status} ${body}`);
  }
  return res.json();
}

// ===== レスポンス型 (バックエンド API の戻り shape) =====
type TasksResponse = { ok: true; items: ClassTaskDto[] };
type MemoResponse = { ok: true; item: ClassMemoDto | null };
type TagsResponse = { ok: true; items: ClassTagDto[] };
type ResourcesResponse = { ok: true; items: ClassResourceDto[] };
type SchoolArticlesResponse = { ok: true; items: Article[] };
type SchoolCampaignsResponse = { ok: true; items: Campaign[] };

// ===== UI カラースキーマ =====
const CATEGORY_STYLES: Record<string, { border: string; bg: string; text: string }> = {
  形態系: { border: "border-orange-200", bg: "bg-orange-50", text: "text-orange-700" },
  機能系: { border: "border-blue-400", bg: "bg-blue-50", text: "text-blue-700" },
  生化学: { border: "border-emerald-200", bg: "bg-emerald-50", text: "text-emerald-700" },
  病理: { border: "border-orange-200", bg: "bg-orange-50", text: "text-orange-700" },
  臨床: { border: "border-teal-200", bg: "bg-teal-50", text: "text-teal-700" },
  default: { border: "border-gray-200", bg: "bg-gray-50", text: "text-gray-700" },
};

function autoDetectCategory(subject: string): string {
  if (!subject) return "default";
  if (subject.includes("病理") || subject.includes("解剖")) return "形態系";
  if (subject.includes("薬理") || subject.includes("生理")) return "機能系";
  if (subject.includes("生化学")) return "生化学";
  if (
    subject.includes("臨床") ||
    subject.includes("PBL") ||
    subject.includes("内科学") ||
    subject.includes("外科学")
  )
    return "臨床";
  return "default";
}

// ===== TimetableClassDto → TimetableClassRow (UI 用) 変換 =====
function entryToClassRow(entry: UserTimetableEntryDto): TimetableClassRow {
  const cls: TimetableClassDto = entry.class;
  const category = autoDetectCategory(cls.title);
  const startTime = cls.startsAt ? cls.startsAt.substring(11, 16) : "";
  const endTime = cls.endsAt ? cls.endsAt.substring(11, 16) : "";
  return {
    id: entry.id,
    classId: cls.id,
    title: cls.title,
    category,
    day: cls.day,
    date: "", // 反復授業のため日付は空 (週内では曜日マッチで配置)
    period: String(cls.period),
    room: cls.room || cls.location || "",
    professor: cls.instructor || "",
    timeStart: startTime,
    timeEnd: endTime,
    timeDisplay:
      startTime && endTime
        ? `${startTime} - ${endTime}`
        : startTime || endTime || "時間未設定",
    style: CATEGORY_STYLES[category] || CATEGORY_STYLES.default,
  };
}

// ===== Article → SchoolArticleRow 変換 =====
function articleToRow(article: Article): SchoolArticleRow {
  return {
    id: String(article.id),
    title: article.title,
    category: article.category,
    date: article.date,
    image: article.image,
    excerpt: article.excerpt || "",
    content: (article as Article & { content?: string }).content || article.excerpt || "",
  };
}

// =============================================================
// コンテナ本体
// =============================================================
export function SchoolWorkspaceClient() {
  const { mutate } = useSWRConfig();

  // --- 画面状態 ---
  const [view, setView] = useState<"main" | "classDetail" | "articleDetail">("main");
  const [activeTab, setActiveTab] = useState<"timetable" | "syllabus" | "articles">(
    "timetable",
  );
  const [selectedClass, setSelectedClass] = useState<TimetableClassRow | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<SchoolArticleRow | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("すべて");
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  // --- SWR 全体データ (15 秒ポーリング) ---
  const {
    data: timetableData,
    isLoading: timetableLoading,
    isValidating: timetableValidating,
  } = useSWR<UserTimetableResponse>("/api/me/timetable", jsonFetcher, {
    refreshInterval: 15000,
    revalidateOnFocus: true,
    keepPreviousData: true,
  });

  const {
    data: articlesData,
    isLoading: articlesLoading,
  } = useSWR<SchoolArticlesResponse>("/api/school/articles", jsonFetcher, {
    refreshInterval: 15000,
    revalidateOnFocus: true,
    keepPreviousData: true,
  });

  const { data: campaignsData } = useSWR<SchoolCampaignsResponse>(
    "/api/school/campaigns",
    jsonFetcher,
    {
      refreshInterval: 15000,
      revalidateOnFocus: true,
      keepPreviousData: true,
    },
  );

  // --- SWR クラス詳細データ (selectedClass がある時だけ取得) ---
  const tasksKey = selectedClass
    ? `/api/syllabus/classes/${selectedClass.classId}/tasks`
    : null;
  const memoKey = selectedClass
    ? `/api/me/class-memos/${selectedClass.classId}`
    : null;
  const tagsKey = selectedClass
    ? `/api/me/class-tags/${selectedClass.classId}`
    : null;
  const resourcesKey = selectedClass
    ? `/api/syllabus/classes/${selectedClass.classId}/resources`
    : null;

  const { data: tasksData, isLoading: tasksLoading } = useSWR<TasksResponse>(
    tasksKey,
    jsonFetcher,
    { refreshInterval: 15000, revalidateOnFocus: true, keepPreviousData: false },
  );
  const { data: memoData } = useSWR<MemoResponse>(memoKey, jsonFetcher, {
    refreshInterval: 15000,
    revalidateOnFocus: true,
  });
  // tags / resources は表示で利用しているが、現状の UI では取得結果のみ保持
  useSWR<TagsResponse>(tagsKey, jsonFetcher, { refreshInterval: 15000 });
  const { data: resourcesData } = useSWR<ResourcesResponse>(resourcesKey, jsonFetcher, {
    refreshInterval: 15000,
  });

  // --- 派生データ ---
  const classRows: TimetableClassRow[] = useMemo(() => {
    const entries = timetableData?.entries ?? [];
    return entries.map(entryToClassRow);
  }, [timetableData]);

  const allTasks: ClassTaskDto[] = useMemo(() => tasksData?.items ?? [], [tasksData]);

  // 未完了タスクを持つクラスID集合 (グリッドのドット表示用)
  // 現状はクラス選択時のみ tasks が取得されるため、未取得クラスは空。
  // 将来 /api/me/class-tasks-summary を追加した場合はここを差し替え。
  const classesWithPendingTasks = useMemo<Set<string>>(() => {
    const set = new Set<string>();
    if (selectedClass && allTasks.length > 0) {
      const hasPending = allTasks.some((t) => t.status !== "submitted");
      if (hasPending) set.add(selectedClass.classId);
    }
    return set;
  }, [allTasks, selectedClass]);

  const articleRows: SchoolArticleRow[] = useMemo(
    () => (articlesData?.items ?? []).map(articleToRow),
    [articlesData],
  );

  const categories = useMemo<string[]>(() => {
    const set = new Set<string>();
    for (const a of articleRows) if (a.category) set.add(a.category);
    return ["すべて", ...Array.from(set)];
  }, [articleRows]);

  const filteredArticles = useMemo<SchoolArticleRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return articleRows.filter((a) => {
      const matchQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        (a.excerpt || "").toLowerCase().includes(q);
      const matchCategory =
        selectedCategory === "すべて" || a.category === selectedCategory;
      return matchQuery && matchCategory;
    });
  }, [articleRows, searchQuery, selectedCategory]);

  const banner = useMemo(() => {
    const c = campaignsData?.items?.[0];
    if (!c) return undefined;
    return {
      campaignId: c.id,
      title: c.title,
      imageUrl: c.img,
      sponsorName: c.company,
    };
  }, [campaignsData]);

  // --- 週移動ハンドラー ---
  const handlePrevWeek = useCallback(() => {
    setCurrentDate((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() - 7);
      return d;
    });
  }, []);
  const handleNextWeek = useCallback(() => {
    setCurrentDate((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() + 7);
      return d;
    });
  }, []);

  // --- 編集ハンドラー (Optimistic UI) ---

  // クラス情報編集: バックエンド側に PATCH ハンドラがまだ無いため、
  // ローカル state でのみ反映 (Phase 2 で /api/me/timetable/classes/[classId] に PATCH を追加予定)。
  const [isEditSaving, setIsEditSaving] = useState(false);
  const onEditClass = useCallback(
    async (
      patch: Partial<
        Pick<
          TimetableClassRow,
          "title" | "room" | "professor" | "timeStart" | "timeEnd" | "period"
        >
      >,
    ) => {
      if (!selectedClass) return;
      setIsEditSaving(true);
      try {
        // 楽観更新
        const next: TimetableClassRow = { ...selectedClass, ...patch } as TimetableClassRow;
        setSelectedClass(next);
        // 注意: 現状 API 側で時間割クラスの PATCH ハンドラ未実装のため、
        // バックエンドへの反映は Phase 2 で対応 (toast で利用者に通知)。
        toast.success("ローカルに編集を反映しました (本番反映は次フェーズで対応)");
      } catch (error) {
        console.error("[onEditClass]", error);
        toast.error("編集の保存に失敗しました");
      } finally {
        setIsEditSaving(false);
      }
    },
    [selectedClass],
  );

  // タスクの完了/未完了トグル
  const onToggleTask = useCallback(
    async (taskId: string, nextCompleted: boolean) => {
      if (!tasksKey) return;
      const nextStatus = nextCompleted ? "submitted" : "todo";

      // 楽観更新
      mutate<TasksResponse>(
        tasksKey,
        (current) =>
          current
            ? {
                ...current,
                items: current.items.map((t) =>
                  t.id === taskId ? { ...t, status: nextStatus } : t,
                ),
              }
            : current,
        { revalidate: false },
      );

      try {
        const res = await fetch(`/api/me/class-task-statuses/${taskId}`, {
          method: "PUT",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        });
        if (!res.ok) throw new Error(`status ${res.status}`);
        // 真実復元 (バックグラウンド)
        mutate(tasksKey);
      } catch (error) {
        console.error("[onToggleTask]", error);
        toast.error("課題の状態更新に失敗しました");
        // 楽観更新をロールバック
        mutate(tasksKey);
      }
    },
    [mutate, tasksKey],
  );

  // タスク追加
  const [isAddingTask, setIsAddingTask] = useState(false);
  const onAddTask = useCallback(
    async (input: { title: string; deadline?: string }) => {
      if (!selectedClass || !tasksKey) return;
      setIsAddingTask(true);
      try {
        const res = await fetch(
          `/api/syllabus/classes/${selectedClass.classId}/tasks`,
          {
            method: "POST",
            credentials: "include",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              title: input.title,
              dueAt: input.deadline || null,
            }),
          },
        );
        if (!res.ok) throw new Error(`status ${res.status}`);
        mutate(tasksKey);
        toast.success("課題を追加しました");
      } catch (error) {
        console.error("[onAddTask]", error);
        toast.error("課題の追加に失敗しました");
      } finally {
        setIsAddingTask(false);
      }
    },
    [mutate, selectedClass, tasksKey],
  );

  // メモ保存
  const [isMemoSaving, setIsMemoSaving] = useState(false);
  const onSaveMemo = useCallback(
    async (body: string) => {
      if (!selectedClass || !memoKey) return;
      setIsMemoSaving(true);

      // 楽観更新
      mutate<MemoResponse>(
        memoKey,
        (current) =>
          current
            ? {
                ...current,
                item: {
                  classId: selectedClass.classId,
                  body,
                  updatedAt: new Date().toISOString(),
                },
              }
            : { ok: true, item: { classId: selectedClass.classId, body, updatedAt: new Date().toISOString() } },
        { revalidate: false },
      );

      try {
        const res = await fetch(`/api/me/class-memos/${selectedClass.classId}`, {
          method: "PUT",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ body }),
        });
        if (!res.ok) throw new Error(`status ${res.status}`);
        mutate(memoKey);
        toast.success("メモを保存しました");
      } catch (error) {
        console.error("[onSaveMemo]", error);
        toast.error("メモの保存に失敗しました");
        mutate(memoKey);
      } finally {
        setIsMemoSaving(false);
      }
    },
    [memoKey, mutate, selectedClass],
  );

  // --- 同期インジケータ ---
  const isSyncing =
    (timetableValidating && !timetableLoading) || isEditSaving || isAddingTask || isMemoSaving;

  // ============================================================
  // 1. 授業詳細ビュー
  // ============================================================
  if (view === "classDetail" && selectedClass) {
    return (
      <SchoolClassDetailView
        classRow={selectedClass}
        tasks={allTasks}
        memo={memoData?.item ?? null}
        resources={resourcesData?.items ?? []}
        loading={tasksLoading}
        isSyncing={isSyncing}
        isSaving={isEditSaving || isAddingTask || isMemoSaving}
        onBack={() => {
          setView("main");
          setSelectedClass(null);
        }}
        onEditClass={onEditClass}
        onToggleTask={onToggleTask}
        onAddTask={onAddTask}
        onSaveMemo={onSaveMemo}
      />
    );
  }

  // ============================================================
  // 2. 記事詳細ビュー
  // ============================================================
  if (view === "articleDetail" && selectedArticle) {
    return (
      <SchoolArticleDetailView
        article={selectedArticle}
        onBack={() => {
          setView("main");
          setSelectedArticle(null);
        }}
      />
    );
  }

  // ============================================================
  // 3. メインビュー (時間割 / シラバス / 記事タブ切替)
  // ============================================================
  return (
    <div className="w-full max-w-lg mx-auto pb-8 bg-white min-h-screen animate-fade-in">
      {/* 共通ヘッダー */}
      <div className="sticky top-0 z-30 bg-white border-b border-gray-100 px-4 py-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            学校
            {isSyncing && <RefreshCcw size={14} className="text-gray-400 animate-spin" />}
          </h2>
          <div className="flex gap-2">
            <button
              aria-label="追加メニュー"
              className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50"
            >
              <Plus size={16} />
            </button>
            <button
              aria-label="メニュー"
              className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50"
            >
              <Menu size={16} />
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto hide-scrollbar">
          <button
            onClick={() => setActiveTab("timetable")}
            className={`shrink-0 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === "timetable"
                ? "bg-orange-500 text-white shadow-md"
                : "bg-gray-50 text-gray-600 hover:bg-orange-50"
            }`}
          >
            📅 時間割
          </button>
          <button
            onClick={() => setActiveTab("syllabus")}
            className={`shrink-0 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === "syllabus"
                ? "bg-orange-500 text-white shadow-md"
                : "bg-gray-50 text-gray-600 hover:bg-orange-50"
            }`}
          >
            📋 シラバス
          </button>
          <button
            onClick={() => setActiveTab("articles")}
            className={`shrink-0 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === "articles"
                ? "bg-orange-500 text-white shadow-md"
                : "bg-gray-50 text-gray-600 hover:bg-orange-50"
            }`}
          >
            📚 勉強系記事
          </button>
        </div>
      </div>

      {/* 初回ロード中インジケータ (タブ切替時はキャッシュ温存) */}
      {timetableLoading && !timetableData && (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-orange-500" size={30} />
        </div>
      )}

      {/* ================= 時間割タブ ================= */}
      {activeTab === "timetable" && (
        <div className="px-3 pt-3">
          <SchoolTimetableTab
            currentDate={currentDate}
            onPrevWeek={handlePrevWeek}
            onNextWeek={handleNextWeek}
            classes={classRows}
            classesWithPendingTasks={classesWithPendingTasks}
            loading={timetableLoading && !timetableData}
            isSyncing={isSyncing}
            onSelectClass={(c) => {
              setSelectedClass(c);
              setView("classDetail");
            }}
          />
        </div>
      )}

      {/* ================= シラバスタブ ================= */}
      {activeTab === "syllabus" && (
        <div className="px-3 pt-3">
          <SchoolSyllabusTab />
        </div>
      )}

      {/* ================= 勉強系記事タブ ================= */}
      {activeTab === "articles" && (
        <div className="px-3 pt-3">
          <SchoolArticlesTab
            articles={filteredArticles}
            categories={categories}
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            loading={articlesLoading && !articlesData}
            banner={banner}
            onChangeSearchQuery={setSearchQuery}
            onChangeCategory={setSelectedCategory}
            onSelectArticle={(a) => {
              setSelectedArticle(a);
              setView("articleDetail");
            }}
            onClearFilters={() => {
              setSearchQuery("");
              setSelectedCategory("すべて");
            }}
          />
        </div>
      )}
    </div>
  );
}
