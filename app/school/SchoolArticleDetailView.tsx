"use client";

/**
 * SchoolArticleDetailView (v1.2)
 *
 * 学校系記事の詳細プレゼンター。
 * 親 (SchoolWorkspaceClient) から `article` と `onBack` のみを受け取る純粋表示。
 */

import { ArrowLeft, Calendar, Share2, Tag } from "lucide-react";
import type { SchoolArticleRow } from "./SchoolArticlesTab";

export type SchoolArticleDetailViewProps = {
  article: SchoolArticleRow;
  onBack: () => void;
};

export function SchoolArticleDetailView({
  article,
  onBack,
}: SchoolArticleDetailViewProps) {
  const handleShare = async () => {
    if (typeof navigator === "undefined") return;
    try {
      if ("share" in navigator) {
        await navigator.share({ title: article.title, url: window.location.href });
        return;
      }
    } catch {
      // ユーザーキャンセル等は静かに無視
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // 何もしない
    }
  };

  return (
    <div className="min-h-screen bg-white pb-20 animate-fade-in">
      <div className="w-full max-w-lg mx-auto">
        <div className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-orange-100 px-4 py-3 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="戻る"
            className="text-gray-600 hover:text-orange-500"
          >
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-base font-bold text-gray-800 flex-1 truncate">記事詳細</h1>
          <button
            type="button"
            onClick={handleShare}
            aria-label="共有"
            className="text-gray-400 hover:text-orange-500"
          >
            <Share2 size={20} />
          </button>
        </div>

        <div className="w-full h-64 bg-gray-100">
          {article.image && (
            <img
              src={article.image}
              alt={article.title}
              className="w-full h-full object-cover"
            />
          )}
        </div>

        <div className="px-4 py-6 border-b border-gray-100">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-bold px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full flex items-center gap-1">
              <Tag size={12} />
              {article.category}
            </span>
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <Calendar size={12} />
              {article.date.replace(/-/g, "/")}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 leading-tight">
            {article.title}
          </h1>
        </div>

        <div className="px-4 py-6 prose prose-sm max-w-none">
          {(article.content || article.excerpt || "本文がありません。")
            .split("\n\n")
            .map((paragraph, idx) => {
              if (paragraph.startsWith("## ")) {
                return (
                  <h2
                    key={idx}
                    className="text-lg font-bold text-gray-800 mt-6 mb-3"
                  >
                    {paragraph.replace("## ", "")}
                  </h2>
                );
              }
              return (
                <p
                  key={idx}
                  className="text-sm text-gray-700 leading-relaxed mb-4"
                >
                  {paragraph}
                </p>
              );
            })}
        </div>
      </div>
    </div>
  );
}
