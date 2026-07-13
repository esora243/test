"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { SaveButton } from "@/components/SaveButton";
import { useSavedItems } from "@/components/SavedItemsContext";
import type { ActivityDetailDto } from "@/lib/activity-dto";

const actionLabels = { apply: "応募する", signup: "申し込む", join: "参加する", attend: "出席する", inquire: "問い合わせる" };

export function ActivityDetailClient({ item }: { item: ActivityDetailDto }) {
  const { isSaved, toggleSaved } = useSavedItems();
  return <article className="w-full max-w-lg mx-auto p-4 pb-24">
    <div className="flex justify-between"><Link href="/activities" className="p-2"><ArrowLeft/></Link><SaveButton saved={isSaved("activity", item.id)} onClick={() => void toggleSaved("activity", item.id)} /></div>
    <span className="text-xs font-bold text-orange-600">{item.kind.name}</span><h1 className="text-2xl font-bold mt-2">{item.title}</h1><p className="text-gray-500 mt-1">{item.hostName}</p>
    <dl className="grid grid-cols-2 gap-2 mt-5 text-sm">{[["対象",item.targetAudience],["場所",item.location],["定員",item.capacityDisplay],["締切",item.deadlineAt ? new Date(item.deadlineAt).toLocaleDateString("ja-JP") : null]].map(([label,value]) => value ? <div key={label} className="rounded-xl bg-orange-50 p-3"><dt className="text-xs text-gray-500">{label}</dt><dd className="font-medium mt-1">{value}</dd></div> : null)}</dl>
    {item.actionUrl ? <a href={item.actionUrl} target="_blank" rel="noopener noreferrer" className="mt-5 flex justify-center items-center gap-2 rounded-xl bg-orange-500 text-white font-bold p-4">{actionLabels[item.actionType]}<ExternalLink size={17}/></a> : <Link href={`/connect?intent=activity&activityId=${item.id}`} className="mt-5 block text-center rounded-xl bg-orange-500 text-white font-bold p-4">この活動について問い合わせる</Link>}
    <div className="mt-6 whitespace-pre-wrap leading-7 text-gray-700">{item.description}</div>
    {item.requirements.length ? <section className="mt-6"><h2 className="font-bold">参加条件</h2><ul className="list-disc pl-5 mt-2">{item.requirements.map((value) => <li key={value}>{value}</li>)}</ul></section> : null}
    <p className="text-xs text-gray-400 mt-8">情報源: {item.source.sourceName ?? "Hugmeid"} / 更新: {new Date(item.source.syncedAt).toLocaleDateString("ja-JP")}</p>
  </article>;
}
