import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SavedItemsBoundary } from "@/components/SavedItemsBoundary";
import { AppLayout } from "@/components/AppLayout";
import { siteConfig } from "@/lib/site";

/**
 * RootLayout (v1.2)
 *
 * Hugmeid mock デザイン反映:
 *   - "Noto Sans JP" / "Inter" フォント、bg-[#FFF9FA] を全体に適用 (globals.css)
 *   - AuthBoundary (→ AuthProvider + LoginModalHost) を SavedItemsBoundary 経由で適用
 *   - AppLayout: PC ヘッダー / SP ボトムナビ レスポンシブ
 *   - themeColor は Next.js 16 仕様に従い viewport export で指定
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.siteUrl,
    siteName: siteConfig.name,
    locale: "ja_JP",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#F97316", // ブランド orange-500 (Hugmeid mock)
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <SavedItemsBoundary>
          <AppLayout>{children}</AppLayout>
        </SavedItemsBoundary>
      </body>
    </html>
  );
}
