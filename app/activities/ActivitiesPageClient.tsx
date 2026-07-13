"use client";

import Link from "next/link";
import { CalendarDays, MapPin, Search, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { SaveButton } from "@/components/SaveButton";
import { useSavedItems } from "@/components/SavedItemsContext";
import type { ActivityListItemDto } from "@/lib/activity-dto";

export function ActivitiesPageClient({ initialItems, initialError = null }: { initialItems: ActivityListItemDto[]; initialError?: string | null }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const { isSaved, toggleSaved } = useSavedItems();
  const kinds = useMemo(() => Array.from(new Map(initialItems.map((item) => [item.kind.code, item.kind])).values()), [initialItems]);
  const items = useMemo(() => initialItems.filter((item) => {
    const text = `${item.title} ${item.hostName} ${item.summary ?? ""} ${item.kind.name}`.toLowerCase();
    return (kind === "all" || item.kind.code === kind) && text.includes(query.trim().toLowerCase());
  }), [initialItems, kind, query]);

  return <div className="w-full max-w-lg mx-auto pb-24">
    <header className="px-4 pt-5 pb-3 bg-white border-b border-orange-100">
      <h1 className="text-2xl font-bold">課外活動</h1><p className="text-sm text-gray-500 mt-1">参加・応募できるプログラムやイベント</p>
      <label className="mt-4 flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2"><Search size={17}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="活動を検索" className="w-full bg-transparent outline-none text-sm" /></label>
      <div className="flex gap-2 overflow-x-auto mt-3 pb-1"><button onClick={() => setKind("all")} className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap ${kind === "all" ? "bg-orange-500 text-white" : "bg-gray-100"}`}>すべて</button>{kinds.map((item) => <button key={item.code} onClick={() => setKind(item.code)} className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap ${kind === item.code ? "bg-orange-500 text-white" : "bg-gray-100"}`}>{item.name}</button>)}</div>
    </header>
    <section className="p-4 space-y-3">
      {initialError ? <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{initialError}</p> : null}
      {!initialError && items.length === 0 ? <p className="rounded-xl bg-white border p-8 text-center text-sm text-gray-500">公開中の課外活動はありません</p> : null}
      {items.map((item) => <article key={item.id} className="rounded-2xl bg-white border border-orange-50 p-4 shadow-sm">
        <div className="flex justify-between gap-3"><Link href={`/activities/${item.slug}`} className="min-w-0 flex-1"><span className="text-xs font-bold text-orange-600">{item.kind.name}</span><h2 className="font-bold mt-1">{item.title}</h2><p className="text-sm text-gray-500 mt-1">{item.hostName}</p></Link><SaveButton compact saved={isSaved("activity", item.id)} onClick={() => void toggleSaved("activity", item.id)} /></div>
        <p className="text-sm text-gray-600 mt-3 line-clamp-2">{item.summary}</p>
        <div className="flex flex-wrap gap-2 mt-3 text-xs text-gray-500">{item.deadlineAt ? <span className="flex gap-1"><CalendarDays size={13}/>締切 {new Date(item.deadlineAt).toLocaleDateString("ja-JP")}</span> : null}{item.location ? <span className="flex gap-1"><MapPin size={13}/>{item.location}</span> : null}<span className="flex gap-1"><Users size={13}/>{item.targetAudience ?? "対象指定なし"}</span></div>
      </article>)}
    </section>
  </div>;
}
