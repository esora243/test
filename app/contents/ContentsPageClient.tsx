"use client";

import Link from "next/link";
import { BookOpen, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { AdBanner } from "@/components/AdBanner";
import { FloatingBanner } from "@/components/FloatingBanner";
import { SaveButton } from "@/components/SaveButton";
import { useSavedItems } from "@/components/SavedItemsContext";
import type { ContentListItemDto } from "@/lib/content-dto";

const typeLabels = { article: "記事", guide: "ガイド", story: "体験談", sponsor_story: "スポンサー", faq: "FAQ" };

export function ContentsPageClient({ initialItems, initialError = null }: { initialItems: ContentListItemDto[]; initialError?: string | null }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const { isSaved, toggleSaved } = useSavedItems();
  const items = useMemo(
    () =>
      initialItems.filter(
        (item) =>
          (type === "all" || item.type === type) &&
          `${item.title} ${item.dek ?? ""} ${item.category.name}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [initialItems, query, type],
  );
  const featured = items[0];
  const recent = featured ? items.slice(1) : items;

  return (
    <>
      <AdBanner
        size="header"
        href="https://example.com/sponsor/articles-fellowship"
        name="奨学金特集・医学生向け給付型プログラム 6 選"
        description="締切前の奨学金・給付型プログラムをまとめてチェック"
        badge="Featured"
      />
      <div className="w-full max-w-lg mx-auto pb-4">
        <header className="bg-white border-b border-brand-100 p-4">
          <h1 className="text-2xl font-bold">コンテンツ</h1>
          <p className="text-sm text-gray-500 mt-1">学びと選択に役立つ記事・ガイド</p>
          <label className="mt-4 flex gap-2 bg-gray-50 rounded-xl p-2">
            <Search size={17} />
            <input
              className="bg-transparent outline-none w-full text-sm"
              placeholder="記事を検索"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className="flex gap-2 overflow-x-auto mt-3">
            {[["all", "すべて"], ...Object.entries(typeLabels)].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setType(key)}
                className={`px-3 py-1.5 text-xs rounded-full whitespace-nowrap ${type === key ? "bg-brand-500 text-white" : "bg-gray-100"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>
        <main className="p-4 space-y-3">
          {initialError ? <p className="bg-red-50 text-red-700 p-4 rounded-xl">{initialError}</p> : null}
          {!initialError && !featured ? (
            <p className="bg-white border rounded-xl p-8 text-center text-gray-500">公開中のコンテンツはありません</p>
          ) : null}
          {featured ? (
            <article className="rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white p-5">
              <div className="flex justify-between">
                <span className="text-xs font-bold">注目の{typeLabels[featured.type]}</span>
                <SaveButton
                  compact
                  saved={isSaved("content", featured.id)}
                  onClick={() => void toggleSaved("content", featured.id)}
                />
              </div>
              <Link href={`/contents/${featured.slug}`}>
                <h2 className="text-xl font-bold mt-5">{featured.title}</h2>
                <p className="mt-2 text-sm text-white/90 line-clamp-3">{featured.dek}</p>
              </Link>
            </article>
          ) : null}
          {recent.map((item) => (
            <article key={item.id} className="flex gap-3 rounded-2xl bg-white border p-4">
              <div className="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center">
                <BookOpen className="text-brand-400" />
              </div>
              <Link href={`/contents/${item.slug}`} className="flex-1 min-w-0">
                <span className="text-xs text-brand-600">{item.category.name}</span>
                <h2 className="font-bold line-clamp-2">{item.title}</h2>
                <p className="text-xs text-gray-500 mt-1">{typeLabels[item.type]}</p>
              </Link>
              <SaveButton
                compact
                saved={isSaved("content", item.id)}
                onClick={() => void toggleSaved("content", item.id)}
              />
            </article>
          ))}
          {recent.length > 0 ? (
            <AdBanner
              size="inline"
              href="https://example.com/sponsor/articles-fellowship"
              name="学費サポート・給付型奨学金の最新案内"
              description="締切前の奨学金・給付型プログラムを LINE で受け取る"
              badge="Sponsored"
            />
          ) : null}
        </main>
      </div>
      <FloatingBanner />
    </>
  );
}
