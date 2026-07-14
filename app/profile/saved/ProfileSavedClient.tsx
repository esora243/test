"use client";

import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { useSavedItems } from "@/components/SavedItemsContext";
import { savedItemEntityId, type SavedItemDto } from "@/lib/saved-items";

/**
 * kakunin /saved/page.tsx のクロス・カテゴリー UI を移植:
 * - 保存済み一覧のカードにアイコン枠 + タイプラベルバッジ + メタ行を追加。
 * - 未ログイン時は大型プロンプトとログインボタンを表示する。
 * - ログイン後の空状態は独立したカード UI に。
 */
function display(item: SavedItemDto) {
  if (item.type === "job")
    return { title: item.job.title, subtitle: item.job.companyName ?? "求人", meta: item.job.location ?? "", href: `/jobs/${item.job.slug}` };
  if (item.type === "activity")
    return { title: item.activity.title, subtitle: item.activity.hostName, meta: item.activity.location ?? "", href: `/activities/${item.activity.slug}` };
  return { title: item.content.title, subtitle: item.content.category.name, meta: "", href: `/contents/${item.content.slug}` };
}

function typeMeta(item: SavedItemDto) {
  if (item.type === "job") return { label: "求人", icon: "💼" };
  if (item.type === "activity") return { label: "課外活動", icon: "🎯" };
  return { label: "コンテンツ", icon: "📰" };
}

export function ProfileSavedClient() {
  const { isLoggedIn, openLoginModal } = useAuth();
  const { savedItems, hydrated, syncing, error, removeSaved } = useSavedItems();

  if (!isLoggedIn) {
    return (
      <div className="w-full max-w-lg mx-auto p-4 flex flex-col items-center justify-center min-h-[60vh]">
        <Bookmark size={48} className="text-brand-light mb-4" />
        <h2 className="text-xl font-bold text-gray-800 mb-2">保存機能</h2>
        <p className="text-sm text-gray-500 mb-6 text-center">
          保存した求人や活動・記事を見るにはログインが必要です
        </p>
        <button
          onClick={openLoginModal}
          className="bg-brand-500 text-white font-bold py-3 px-8 rounded-full shadow-sm hover:bg-brand-600 transition-colors"
        >
          ログインする
        </button>
      </div>
    );
  }

  const resolved = savedItems.map((item) => {
    const info = display(item);
    const id = savedItemEntityId(item);
    return { item, info, id, type: typeMeta(item) };
  });

  return (
    <div className="w-full max-w-lg mx-auto pb-4 animate-fade-in">
      <div className="sticky top-[calc(var(--hugmeid-nav-top,52px)+48px)] z-30 bg-brand-50/90 backdrop-blur-md pt-4 pb-3 px-4 border-b border-brand-light">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <Bookmark className="text-brand-500" /> 保存済み
        </h2>
        <p className="text-xs text-gray-500 mt-1">求人・課外活動・コンテンツをまとめて確認</p>
      </div>

      <div className="px-4 pt-6 space-y-4">
        {!hydrated || syncing ? (
          <div className="text-center text-sm text-gray-500">読み込み中...</div>
        ) : error ? (
          <p className="bg-red-50 text-red-700 p-4 rounded-xl">{error}</p>
        ) : resolved.length === 0 ? (
          <div className="bg-white rounded-2xl border border-brand-light p-8 text-center">
            <Bookmark className="mx-auto text-brand-light mb-3" size={40} />
            <p className="font-bold text-gray-800 mb-2">保存済みアイテムはまだありません</p>
            <p className="text-sm text-gray-500">記事・求人・活動詳細から保存すると、ここに一覧表示されます。</p>
          </div>
        ) : (
          resolved.map(({ item, info, id, type }) => (
            <article
              key={`${item.type}:${id}`}
              className="bg-white rounded-2xl border border-brand-50 p-4 shadow-sm flex items-start gap-3"
            >
              <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-500 flex items-center justify-center shrink-0 text-lg">
                <span aria-hidden>{type.icon}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-brand-light/40 text-brand-700">
                    {type.label}
                  </span>
                </div>
                <Link href={info.href} className="font-bold text-gray-800 hover:text-brand-700 transition-colors block line-clamp-2">
                  {info.title}
                </Link>
                <p className="text-sm text-gray-500 mt-1">{info.subtitle}</p>
                {info.meta ? <p className="text-xs text-gray-400 mt-1">{info.meta}</p> : null}
              </div>
              <button
                aria-label="保存を解除"
                onClick={() => void removeSaved(item.type, id)}
                className="text-gray-300 hover:text-red-500 transition-colors"
              >
                <Trash2 size={18} />
              </button>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
