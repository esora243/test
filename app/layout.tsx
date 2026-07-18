import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

// メタデータ用の表示ラベル (UI ヘッダーや slog 41 など製品面のメタ参照)。
const metaAppName = "Hugmeid";
export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: metaAppName,
  description: siteConfig.description,
  openGraph: {
    title: metaAppName,
    description: siteConfig.description,
    url: siteConfig.siteUrl,
    siteName: metaAppName,
    locale: "ja_JP",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
