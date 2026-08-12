import type { Metadata } from "next";
import { AuthBoundary } from "@/components/AuthBoundary";
import { NotificationSettingsClient } from "./NotificationSettingsClient";

export const metadata: Metadata = {
  title: "通知設定",
  description: "授業・課題・変更のお知らせについて希望を設定できます。",
};

export default function NotificationSettingsPage() {
  return (
    <AuthBoundary>
      <NotificationSettingsClient />
    </AuthBoundary>
  );
}
