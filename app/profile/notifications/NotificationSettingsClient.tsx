"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { PageHeader } from "@/components/ui/PageHeader";
import { NumberField, Toggle } from "@/components/ui/Toggle";
import { readRequiredApiJson } from "@/lib/api-client";
import type { NotificationSettingsDto } from "@/lib/notification-settings-contract";

type Success = { ok: true; item: NotificationSettingsDto };

const TOGGLE_FIELDS = [
  { key: "classReminderEnabled", label: "授業前のお知らせ" },
  { key: "taskDueReminderEnabled", label: "課題期限のお知らせ" },
  { key: "classChangeNotificationEnabled", label: "授業変更のお知らせ" },
] as const;

function NotificationShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface-canvas pb-20">
      <PageHeader
        sticky
        title="通知の希望設定"
        description="希望を保存できます。LINEへの自動配信はまだ開始していません。"
      />
      <Container className="space-y-4 py-section">{children}</Container>
    </div>
  );
}

export function NotificationSettingsClient() {
  const { hydrated, isLoggedIn, openLoginModal } = useAuth();
  const [settings, setSettings] = useState<NotificationSettingsDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!hydrated || !isLoggedIn) return;
    let cancelled = false;

    void (async () => {
      setError(null);
      try {
        const response = await fetch("/api/me/notification-settings", { cache: "no-store" });
        const item = (await readRequiredApiJson<Success>(response, "通知設定を取得できませんでした")).item;
        if (!cancelled) setSettings(item);
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "通知設定を取得できませんでした");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrated, isLoggedIn]);

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const response = await fetch("/api/me/notification-settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(settings),
      });
      setSettings((await readRequiredApiJson<Success>(response, "通知設定を保存できませんでした")).item);
      toast.success("通知の希望設定を保存しました");
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "保存できませんでした");
    } finally {
      setSaving(false);
    }
  };

  if (!hydrated) {
    return (
      <NotificationShell>
        <LoadingState label="通知設定を読み込んでいます" />
      </NotificationShell>
    );
  }

  if (!isLoggedIn) {
    return (
      <NotificationShell>
        <Card className="p-8 text-center">
          <p className="text-lead font-bold text-primary">ログインが必要です</p>
          <p className="mb-6 mt-2 text-body text-secondary">通知設定を確認・変更するにはログインが必要です。</p>
          <Button fullWidth onClick={openLoginModal}>
            LINEでログインする
          </Button>
          <Link
            href="/profile"
            prefetch={false}
            className="mt-4 inline-block text-body font-bold text-brand-600 hover:text-brand-700"
          >
            マイページへ戻る
          </Link>
        </Card>
      </NotificationShell>
    );
  }

  if (error) {
    return (
      <NotificationShell>
        <ErrorState
          title="通知設定を表示できません"
          description="時間をおいて、もう一度お試しください。"
          detail={error}
          action={
            <Link
              href="/profile"
              prefetch={false}
              className="text-body font-bold text-brand-600 hover:text-brand-700"
            >
              マイページへ戻る
            </Link>
          }
        />
      </NotificationShell>
    );
  }

  if (!settings) {
    return (
      <NotificationShell>
        <LoadingState label="通知設定を読み込んでいます" />
      </NotificationShell>
    );
  }

  return (
    <NotificationShell>
      <Card className="divide-y divide-subtle p-4">
        {TOGGLE_FIELDS.map((fieldDefinition) => (
          <Toggle
            key={fieldDefinition.key}
            label={fieldDefinition.label}
            checked={Boolean(settings[fieldDefinition.key])}
            onChange={(checked) => setSettings({ ...settings, [fieldDefinition.key]: checked })}
          />
        ))}
        <NumberField
          label="授業の何分前に知らせる"
          unit="分前"
          min={0}
          max={1440}
          value={settings.classReminderMinutesBefore}
          onChange={(value) => setSettings({ ...settings, classReminderMinutesBefore: value })}
        />
        <NumberField
          label="課題の何日前に知らせる"
          unit="日前"
          min={0}
          max={30}
          value={settings.taskDueReminderDaysBefore}
          onChange={(value) => setSettings({ ...settings, taskDueReminderDaysBefore: value })}
        />
      </Card>

      <Button size="lg" fullWidth disabled={saving} onClick={() => void save()}>
        {saving ? "保存中..." : "保存する"}
      </Button>
    </NotificationShell>
  );
}
