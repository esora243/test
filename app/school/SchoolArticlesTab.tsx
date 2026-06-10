"use client";

/**
 * SchoolArticlesTab (v1.2 / Step 4)
 *
 * 勉強系記事タブのプレゼンター。
 *  - 検索バー + カテゴリピル
 *  - 記事カード一覧 (画像 + カテゴリタグ + 日付 + タイトル + 抜粋)
 *  - 上部 FloatingBanner (Props で 1 件渡された場合のみ表示)
 *  - 結果 0 件時は dashed border の空ステート + 検索クリアボタン
 */

import Link from "next/link";
import { Loader2, Search, X } from "lucide-react";

export type SchoolArticleRow = {
  id: string;
  title: string;
  category: string;
  date: string;
  image: string;
  excerpt: string;
  content: string;
};

export type SchoolArticleBannerProps = {
  campaignId?: string;
  title: string;
  imageUrl: string;
  sponsorName: string;
};

export type SchoolArticlesTabProps = {
  articles: SchoolArticleRow[];
  categories: string[];
  searchQuery: string;
  selectedCategory: string;
  loading: boolean;
  banner?: SchoolArticleBannerProps;
  onChangeSearchQuery: (q: string) => void;
  onChangeCategory: (c: string) => void;
  onSelectArticle: (article: SchoolArticleRow) => void;
  onClearFilters: () => void;
};

function SchoolFloatingBanner({
  campaignId,
  title,
  imageUrl,
  sponsorName,
}: SchoolArticleBannerProps) {
  const fallbackImg =
    "https://images.unsplash.com/photo-1758691462848-ba1e929da259?auto=format&fit=crop&q=80&w=1080";

  const card = (
    <div className="mx-1 mt-2 mb-4 rounded-xl overflow-hidden relative h-24 shadow-sm border border-gray-100 group cursor-pointer">
      <img
        src={imageUrl || fallbackImg}
        alt={title}
        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-transparent p-4 flex flex-col justify-center">
        <div className="flex items-center gap-2 mb-1">
          <span className="bg-orange-500/95 text-white text-[9px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm">
            PR
          </span>
          <span className="text-[10px] text-orange-300 font-bold truncate">
            {sponsorName}
          </span>
        </div>
        <h3 className="text-white text-sm font-bold leading-tight line-clamp-2">
          {title}
        </h3>
      </div>
    </div>
  );

  if (!campaignId) return card;
  return (
    <Link href={`/campaign/${campaignId}`} className="block">
      {card}
    </Link>
  );
}

export function SchoolArticlesTab({
  articles,
  categories,
  searchQuery,
  selectedCategory,
  loading,
  banner,
  onChangeSearchQuery,
  onChangeCategory,
  onSelectArticle,
  onClearFilters,
}: SchoolArticlesTabProps) {
  return (
    <div className="space-y-4 animate-fade-in">
      {/* バナー */}
      {banner && <SchoolFloatingBanner {...banner} />}

      {/* 検索バー */}
      <div className="relative px-1">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-gray-400" />
        </div>
        <input
          type="text"
          placeholder="記事を検索..."
          value={searchQuery}
          onChange={(e) => onChangeSearchQuery(e.target.value)}
          className="block w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-xl leading-5 bg-gray-50 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 sm:text-sm transition-colors"
        />
      </div>

      {/* カテゴリピル */}
      <div className="flex gap-2 overflow-x-auto px-1 pb-1 hide-scrollbar">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => onChangeCategory(category)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-colors border ${
              selectedCategory === category
                ? "bg-gray-800 border-gray-800 text-white"
                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* 記事リスト */}
      <div className="space-y-3 pb-6">
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="animate-spin text-orange-500" size={30} />
          </div>
        ) : articles.length > 0 ? (
          articles.map((article) => (
            <button
              key={article.id}
              type="button"
              onClick={() => onSelectArticle(article)}
              className="w-full bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex hover:shadow-md transition-shadow cursor-pointer text-left"
            >
              <img
                src={article.image}
                alt={article.title}
                className="w-28 h-28 object-cover shrink-0"
              />
              <div className="p-3 flex flex-col justify-center min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-orange-500 font-bold px-1.5 py-0.5 bg-orange-50 rounded-sm">
                    {article.category}
                  </span>
                  <span className="text-[10px] text-gray-400">
                    {article.date ? article.date.replace(/-/g, "/") : ""}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-gray-800 line-clamp-2 mb-1 leading-tight">
                  {article.title}
                </h4>
                <p className="text-xs text-gray-500 line-clamp-2 leading-tight">
                  {article.excerpt}
                </p>
              </div>
            </button>
          ))
        ) : (
          <div className="text-center py-10 bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <p className="text-gray-500 text-sm font-bold">記事が見つかりません</p>
            {(searchQuery !== "" || selectedCategory !== "すべて") && (
              <button
                type="button"
                onClick={onClearFilters}
                className="mt-2 inline-flex items-center gap-1 text-orange-500 text-xs font-bold underline"
              >
                <X size={12} /> 検索条件をクリア
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
