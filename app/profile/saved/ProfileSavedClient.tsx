"use client";

import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import { useSavedItems } from "@/components/SavedItemsContext";
import { savedItemEntityId, type SavedItemDto } from "@/lib/saved-items";

function display(item: SavedItemDto) {
  if (item.type === "job") return { title: item.job.title, subtitle: item.job.companyName ?? "求人", href: `/jobs/${item.job.slug}` };
  if (item.type === "activity") return { title: item.activity.title, subtitle: item.activity.hostName, href: `/activities/${item.activity.slug}` };
  return { title: item.content.title, subtitle: item.content.category.name, href: `/contents/${item.content.slug}` };
}

export function ProfileSavedClient() {
  const { savedItems, hydrated, syncing, error, removeSaved } = useSavedItems();
  return <div className="max-w-lg mx-auto p-4 pb-24"><h1 className="text-2xl font-bold">保存済み</h1><p className="text-sm text-gray-500 mt-1">求人・課外活動・コンテンツをまとめて確認</p><div className="mt-5 space-y-3">{!hydrated || syncing ? <p>読み込み中...</p> : error ? <p className="bg-red-50 text-red-700 p-4 rounded-xl">{error}</p> : savedItems.length === 0 ? <div className="bg-white border rounded-2xl p-8 text-center"><Bookmark className="mx-auto text-orange-200"/><p className="mt-3 text-gray-500">保存済みアイテムはありません</p></div> : savedItems.map((item) => { const info = display(item); const id = savedItemEntityId(item); return <article key={`${item.type}:${id}`} className="bg-white border rounded-2xl p-4 flex gap-3"><Link href={info.href} className="flex-1"><span className="text-xs text-orange-600">{item.type === "job" ? "求人" : item.type === "activity" ? "課外活動" : "コンテンツ"}</span><h2 className="font-bold">{info.title}</h2><p className="text-sm text-gray-500">{info.subtitle}</p></Link><button aria-label="保存を解除" onClick={() => void removeSaved(item.type, id)}><Trash2 className="text-gray-400" size={18}/></button></article>; })}</div></div>;
}
