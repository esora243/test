"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdBanner } from "@/components/AdBanner";
import { SaveButton } from "@/components/SaveButton";
import { useSavedItems } from "@/components/SavedItemsContext";
import type { ContentDetailDto } from "@/lib/content-dto";
import { MarkdownContent } from "@/components/MarkdownContent";

export function ContentDetailClient({ item }: { item: ContentDetailDto }) {
  const { isSaved, toggleSaved } = useSavedItems();
  return <><AdBanner
      size="inline"
      href="https://example.com/sponsor/school-tuition"
      name="学費サポート・給付型奨学金の最新案内"
      description="医学生向け給付型プログラムを LINE で受け取る"
      badge="Sponsored"
    />
    <article className="max-w-lg mx-auto p-4 pb-4"><div className="flex justify-between"><Link href="/contents" className="p-2"><ArrowLeft/></Link><SaveButton saved={isSaved("content", item.id)} onClick={() => void toggleSaved("content", item.id)}/></div><span className="text-xs font-bold text-brand-600">{item.category.name}</span><h1 className="text-2xl font-bold mt-2">{item.title}</h1>{item.dek ? <p className="text-gray-500 mt-3 text-lg">{item.dek}</p> : null}<div className="mt-7 text-gray-700"><MarkdownContent source={item.body}/></div><div className="flex gap-2 mt-8">{item.relatedActivitySlug ? <Link href={`/activities/${item.relatedActivitySlug}`} className="rounded-xl bg-brand-500 text-white p-3 font-bold">関連する活動を見る</Link> : null}{item.relatedJobSlug ? <Link href={`/jobs/${item.relatedJobSlug}`} className="rounded-xl bg-brand-500 text-white p-3 font-bold">関連する求人を見る</Link> : null}</div></article></>;
}
