"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { readRequiredApiJson } from "@/lib/api-client";
import type { NotificationSettingsDto } from "@/lib/notification-settings-contract";

type Success = { ok: true; item: NotificationSettingsDto };
export function NotificationSettingsClient() {
  const [settings, setSettings] = useState<NotificationSettingsDto | null>(null); const [error, setError] = useState<string | null>(null); const [saving, setSaving] = useState(false);
  useEffect(() => { void (async () => { try { const response = await fetch("/api/me/notification-settings", { cache: "no-store" }); setSettings((await readRequiredApiJson<Success>(response, "通知設定を取得できませんでした")).item); } catch (caught) { setError(caught instanceof Error ? caught.message : "通知設定を取得できませんでした"); } })(); }, []);
  const save = async () => { if (!settings) return; setSaving(true); try { const response = await fetch("/api/me/notification-settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(settings) }); setSettings((await readRequiredApiJson<Success>(response, "通知設定を保存できませんでした")).item); toast.success("通知の希望設定を保存しました"); } catch (caught) { toast.error(caught instanceof Error ? caught.message : "保存できませんでした"); } finally { setSaving(false); } };
  if (error) return <div className="max-w-lg mx-auto p-4 text-red-700">{error}</div>; if (!settings) return <div className="max-w-lg mx-auto p-4">読み込み中...</div>;
  return <div className="max-w-lg mx-auto p-4 pb-24"><h1 className="text-2xl font-bold">通知の希望設定</h1><p className="text-sm text-gray-500 mt-2">希望を保存できます。LINEへの自動配信はまだ開始していません。</p><div className="mt-5 space-y-3 bg-white border rounded-2xl p-4">{[["classReminderEnabled","授業前のお知らせ"],["taskDueReminderEnabled","課題期限のお知らせ"],["classChangeNotificationEnabled","授業変更のお知らせ"]].map(([key,label]) => <label key={key} className="flex justify-between py-2"><span>{label}</span><input type="checkbox" checked={Boolean(settings[key as keyof NotificationSettingsDto])} onChange={(event) => setSettings({ ...settings, [key]: event.target.checked })}/></label>)}<label className="block text-sm">授業の何分前<input type="number" min={0} max={1440} value={settings.classReminderMinutesBefore} onChange={(event) => setSettings({ ...settings, classReminderMinutesBefore: Number(event.target.value) })} className="ml-3 border rounded p-1 w-20"/></label><label className="block text-sm">課題の何日前<input type="number" min={0} max={30} value={settings.taskDueReminderDaysBefore} onChange={(event) => setSettings({ ...settings, taskDueReminderDaysBefore: Number(event.target.value) })} className="ml-3 border rounded p-1 w-20"/></label></div><button disabled={saving} onClick={() => void save()} className="w-full mt-4 rounded-xl bg-orange-500 text-white font-bold p-3 disabled:opacity-50">保存する</button></div>;
}
