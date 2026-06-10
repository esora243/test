"use client";

/**
 * SchoolClassDetailView (v1.2 / Step 3)
 *
 * 授業詳細ビューのプレゼンター。
 *  - ヘッダー (戻る / メニュー)
 *  - 「基本情報 / 課題 / メモ」の 3 タブ切替 (ローカル状態)
 *  - 基本情報タブ: Zoom リンク + 編集ボタン (編集モードへ遷移)
 *  - 課題タブ: タスク一覧 (Optimistic UI) + 追加フォーム
 *  - メモタブ: テキストエリア + 保存ボタン
 *  - データ取得・状態更新は親 (SchoolWorkspaceClient) のハンドラー経由
 */

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Check,
  ChevronLeft,
  Clock,
  Edit2,
  Loader2,
  MapPin,
  MoreVertical,
  Plus,
  RefreshCcw,
  Save,
  Video,
  X,
} from "lucide-react";
import type {
  ClassMemoDto,
  ClassResourceDto,
  ClassTaskDto,
} from "@/lib/class-detail-dto";
import type { TimetableClassRow } from "./SchoolTimetableTab";

const ROW_PERIODS = ["1", "2", "3", "4", "5", "6", "special"];

export type SchoolClassDetailViewProps = {
  classRow: TimetableClassRow;
  tasks: ClassTaskDto[];
  memo: ClassMemoDto | null;
  resources: ClassResourceDto[];

  loading: boolean;
  isSyncing: boolean;
  isSaving: boolean;

  onBack: () => void;

  onEditClass: (patch: {
    title?: string;
    room?: string;
    professor?: string;
    timeStart?: string;
    timeEnd?: string;
    period?: string;
  }) => Promise<void>;

  onToggleTask: (taskId: string, nextCompleted: boolean) => Promise<void>;
  onAddTask: (input: { title: string; deadline?: string }) => Promise<void>;
  onSaveMemo: (body: string) => Promise<void>;
};

type DetailTab = "info" | "tasks" | "memos";

export function SchoolClassDetailView({
  classRow,
  tasks,
  memo,
  resources,
  loading,
  isSyncing,
  isSaving,
  onBack,
  onEditClass,
  onToggleTask,
  onAddTask,
  onSaveMemo,
}: SchoolClassDetailViewProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>("info");
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<{
    title: string;
    room: string;
    professor: string;
    timeStart: string;
    timeEnd: string;
    period: string;
  }>(() => ({
    title: classRow.title,
    room: classRow.room,
    professor: classRow.professor,
    timeStart: classRow.timeStart,
    timeEnd: classRow.timeEnd,
    period: classRow.period,
  }));

  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTaskForm, setNewTaskForm] = useState({ title: "", deadline: "" });

  const [memoBody, setMemoBody] = useState<string>(memo?.body ?? "");
  // メモが SWR 経由で更新された場合、初期ロード時のみ反映 (編集中の上書きを避ける)
  useEffect(() => {
    if (memo && memoBody === "") {
      setMemoBody(memo.body ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memo?.classId]);

  const zoomResource = useMemo<ClassResourceDto | undefined>(
    () => resources.find((r) => r.type === "zoom_url"),
    [resources],
  );

  // ============================================================
  // 編集モード
  // ============================================================
  if (isEditing) {
    return (
      <div className="w-full max-w-lg mx-auto bg-white min-h-screen pb-20 animate-fade-in">
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-4 bg-white/90 backdrop-blur-md border-b border-gray-100">
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            aria-label="編集を中止"
            className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-200 hover:bg-gray-50"
          >
            <X size={20} className="text-gray-600" />
          </button>
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            授業の編集
            {isSyncing && (
              <RefreshCcw size={14} className="text-orange-500 animate-spin" />
            )}
          </h2>
          <div className="w-10 h-10" />
        </div>

        <div className="px-5 pt-6 space-y-5">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5">授業名</label>
            <input
              type="text"
              value={editForm.title}
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 font-bold focus:bg-white focus:ring-2 focus:ring-orange-100 focus:outline-none transition-all"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">開始時間</label>
              <input
                type="time"
                value={editForm.timeStart}
                onChange={(e) => setEditForm({ ...editForm, timeStart: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 font-bold focus:bg-white focus:ring-2 focus:ring-orange-100 focus:outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">終了時間</label>
              <input
                type="time"
                value={editForm.timeEnd}
                onChange={(e) => setEditForm({ ...editForm, timeEnd: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 font-bold focus:bg-white focus:ring-2 focus:ring-orange-100 focus:outline-none transition-all"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">教室</label>
              <input
                type="text"
                value={editForm.room}
                onChange={(e) => setEditForm({ ...editForm, room: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 font-bold focus:bg-white focus:ring-2 focus:ring-orange-100 focus:outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">時限枠</label>
              <select
                value={editForm.period}
                onChange={(e) => setEditForm({ ...editForm, period: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 font-bold focus:bg-white focus:ring-2 focus:ring-orange-100 focus:outline-none transition-all"
              >
                {ROW_PERIODS.map((p) => (
                  <option key={p} value={p}>
                    {p === "special" ? "特別枠" : `${p}限`}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1.5">担当教員</label>
            <input
              type="text"
              value={editForm.professor}
              onChange={(e) => setEditForm({ ...editForm, professor: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 font-bold focus:bg-white focus:ring-2 focus:ring-orange-100 focus:outline-none transition-all"
            />
          </div>

          <div className="pt-6 pb-10">
            <button
              type="button"
              onClick={async () => {
                await onEditClass(editForm);
                setIsEditing(false);
              }}
              disabled={isSaving}
              className="w-full flex items-center justify-center gap-2 py-4 bg-orange-500 text-white rounded-xl font-bold shadow-sm hover:bg-orange-600 transition-colors disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
              保存して完了
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // 通常表示
  // ============================================================
  const periodLabel = classRow.period === "special" ? "特別枠" : `${classRow.period}限`;

  return (
    <div className="w-full max-w-lg mx-auto bg-white min-h-screen pb-20 animate-fade-in">
      <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-4 bg-white/90 backdrop-blur-md border-b border-gray-100">
        <button
          type="button"
          onClick={onBack}
          aria-label="戻る"
          className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-200 hover:bg-gray-50"
        >
          <ChevronLeft size={20} className="text-gray-600" />
        </button>
        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
          授業の詳細
          {isSyncing && <RefreshCcw size={14} className="text-gray-400 animate-spin" />}
        </h2>
        <button
          type="button"
          aria-label="メニュー"
          className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-200 hover:bg-gray-50"
        >
          <MoreVertical size={20} className="text-gray-600" />
        </button>
      </div>

      <div className="px-5 pt-4">
        <span className="inline-block px-3 py-1 bg-blue-50 text-blue-600 text-xs rounded-full font-bold mb-3 border border-blue-100">
          {classRow.category === "default" ? "一般講義" : classRow.category}
        </span>
        <h1 className="text-2xl font-bold text-gray-900 mb-3">{classRow.title}</h1>
        <p className="text-sm text-gray-700 mb-6 font-medium">
          {classRow.day}・{periodLabel} {classRow.timeDisplay} {classRow.room}{" "}
          {classRow.professor}
        </p>

        {/* タブ */}
        <div className="flex justify-between border-b border-gray-200 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("info")}
            className={`pb-3 font-bold text-sm px-4 transition-colors ${
              activeTab === "info"
                ? "border-b-2 border-orange-400 text-orange-500"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            基本情報
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tasks")}
            className={`pb-3 font-bold text-sm px-4 transition-colors ${
              activeTab === "tasks"
                ? "border-b-2 border-orange-400 text-orange-500"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            課題
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("memos")}
            className={`pb-3 font-bold text-sm px-4 transition-colors ${
              activeTab === "memos"
                ? "border-b-2 border-orange-400 text-orange-500"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            メモ・通知
          </button>
        </div>

        {/* ===== 基本情報タブ ===== */}
        {activeTab === "info" && (
          <div className="animate-fade-in">
            <h3 className="font-bold text-sm text-gray-800 mb-3">授業情報</h3>
            <div className="bg-gray-50 rounded-2xl p-4 mb-4">
              <div className="flex py-2 border-b border-gray-200">
                <div className="w-24 text-xs text-gray-600 flex items-center gap-2">
                  <Clock size={14} /> 時間
                </div>
                <div className="text-xs font-medium text-gray-800">
                  {classRow.timeDisplay}
                </div>
              </div>
              <div className="flex py-3 border-b border-gray-200">
                <div className="w-24 text-xs text-gray-600 flex items-center gap-2">
                  <Calendar size={14} /> 日付
                </div>
                <div className="text-xs font-medium text-gray-800">
                  {classRow.date ? classRow.date.replace(/-/g, "/") : "毎週"}
                </div>
              </div>
              <div className="flex py-3 border-b border-gray-200">
                <div className="w-24 text-xs text-gray-600 flex items-center gap-2">
                  <MapPin size={14} /> 教室
                </div>
                <div className="text-xs font-medium text-gray-800">
                  {classRow.room || "未設定"}
                </div>
              </div>
              <div className="flex py-3 items-center">
                <div className="w-24 text-xs text-gray-600 flex items-center gap-2">
                  <Video size={14} /> Zoom URL
                </div>
                <div className="text-xs font-medium text-blue-500 truncate">
                  {zoomResource?.url || "（登録なし）"}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mb-8">
              <a
                href={zoomResource?.url || "#"}
                target={zoomResource ? "_blank" : undefined}
                rel={zoomResource ? "noopener noreferrer" : undefined}
                onClick={(e) => {
                  if (!zoomResource) e.preventDefault();
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-bold transition-colors ${
                  zoomResource
                    ? "border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100"
                    : "border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed"
                }`}
              >
                <Video size={16} /> Zoomを開く
              </a>
              <button
                type="button"
                onClick={() => {
                  setEditForm({
                    title: classRow.title,
                    room: classRow.room,
                    professor: classRow.professor,
                    timeStart: classRow.timeStart,
                    timeEnd: classRow.timeEnd,
                    period: classRow.period,
                  });
                  setIsEditing(true);
                }}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-gray-300 text-gray-700 text-sm font-bold hover:bg-gray-50 transition-colors"
              >
                {isSyncing ? <Loader2 size={16} className="animate-spin" /> : <Edit2 size={16} />}{" "}
                編集する
              </button>
            </div>
          </div>
        )}

        {/* ===== 課題タブ ===== */}
        {activeTab === "tasks" && (
          <div className="animate-fade-in">
            <h3 className="font-bold text-sm text-gray-800 mb-3">課題</h3>
            <div className="bg-gray-50 rounded-2xl p-4 mb-8 space-y-4">
              {loading ? (
                <div className="flex justify-center py-6">
                  <Loader2 className="animate-spin text-orange-500" size={20} />
                </div>
              ) : tasks.length === 0 ? (
                <p className="text-sm text-gray-500 font-medium">
                  登録されている課題はありません。
                </p>
              ) : (
                tasks.map((task) => {
                  const completed = task.status === "submitted";
                  return (
                    <div
                      key={task.id}
                      className={`flex gap-3 pb-4 border-b border-gray-200 ${
                        completed ? "opacity-50" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id, !completed)}
                        aria-label={completed ? "未完了に戻す" : "完了にする"}
                        className={`rounded w-5 h-5 flex items-center justify-center shrink-0 mt-0.5 cursor-pointer transition-colors ${
                          completed
                            ? "bg-orange-500 text-white border-orange-500"
                            : "border-2 border-amber-500 bg-amber-50 hover:bg-amber-100"
                        }`}
                      >
                        {completed && <Check size={14} strokeWidth={3} />}
                      </button>
                      <div className="flex-1">
                        <p
                          className={`text-sm font-bold ${
                            completed
                              ? "text-gray-800 line-through decoration-gray-500"
                              : "text-gray-800"
                          }`}
                        >
                          {task.title}
                        </p>
                        <p
                          className={`text-xs mt-1 font-bold ${
                            completed ? "text-gray-500" : "text-amber-600"
                          }`}
                        >
                          期限：
                          {task.dueAt
                            ? new Date(task.dueAt).toLocaleDateString("ja-JP")
                            : "指定なし"}
                        </p>
                        {task.description && (
                          <p className="text-xs mt-1 text-gray-500 whitespace-pre-line">
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {/* 課題追加フォーム */}
              {isAddingTask ? (
                <div className="pt-2 animate-fade-in">
                  <input
                    type="text"
                    placeholder="課題のタイトル..."
                    value={newTaskForm.title}
                    onChange={(e) =>
                      setNewTaskForm({ ...newTaskForm, title: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm font-bold mb-2 focus:ring-2 focus:ring-orange-100 focus:outline-none"
                  />
                  <input
                    type="date"
                    value={newTaskForm.deadline}
                    onChange={(e) =>
                      setNewTaskForm({ ...newTaskForm, deadline: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 mb-3 focus:ring-2 focus:ring-orange-100 focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingTask(false);
                        setNewTaskForm({ title: "", deadline: "" });
                      }}
                      className="flex-1 py-2 bg-white border border-gray-200 rounded-lg text-sm font-bold text-gray-600"
                    >
                      キャンセル
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onAddTask({
                          title: newTaskForm.title,
                          deadline: newTaskForm.deadline || undefined,
                        });
                        setNewTaskForm({ title: "", deadline: "" });
                        setIsAddingTask(false);
                      }}
                      disabled={isSaving || !newTaskForm.title}
                      className="flex-1 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold disabled:opacity-50 flex items-center justify-center"
                    >
                      {isSaving ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        "追加する"
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddingTask(true)}
                  className="flex items-center gap-2 text-orange-500 text-sm font-bold py-1 hover:text-orange-600 transition-colors"
                >
                  <Plus size={16} /> 新しい課題を追加
                </button>
              )}
            </div>
          </div>
        )}

        {/* ===== メモタブ ===== */}
        {activeTab === "memos" && (
          <div className="animate-fade-in">
            <h3 className="font-bold text-sm text-gray-800 mb-3">メモ</h3>
            <div className="bg-gray-50 rounded-2xl p-4 mb-4">
              <textarea
                value={memoBody}
                onChange={(e) => setMemoBody(e.target.value)}
                placeholder="この授業に関するメモを書く..."
                rows={8}
                className="w-full px-3 py-3 border border-gray-200 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 transition-all resize-none"
              />
              {memo?.updatedAt && (
                <p className="text-[10px] text-gray-400 mt-2">
                  最終更新: {new Date(memo.updatedAt).toLocaleString("ja-JP")}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSaveMemo(memoBody)}
              disabled={isSaving}
              className="w-full flex items-center justify-center gap-2 py-3 bg-orange-500 text-white rounded-xl font-bold shadow-sm hover:bg-orange-600 transition-colors disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}{" "}
              メモを保存
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
