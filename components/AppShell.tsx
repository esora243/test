import Link from "next/link";
import { BookOpen, Briefcase, GraduationCap, User, Users } from "lucide-react";
import type { ReactNode } from "react";
import { ActiveNavLink } from "@/components/ActiveNavLink";
import { AppBrowserChrome } from "@/components/AppBrowserChrome";
import { AppToaster } from "@/components/AppToaster";
import { LegalConsentGate } from "@/components/LegalConsentGate";
import { LineFollowFloating } from "@/components/LineFollowFloating";

/**
 * kakunin (TestAPP) 由来 Navy デザイン仕様の AppShell:
 * - サイト名 / タグラインをヘッダーに出さない (kakunin AppLayout に準拠)。
 * - 5タブ (学校 / 求人 / 課外活動 / コンテンツ / マイページ) を
 *   画面下部の固定ナビではなく、画面上部の `<header>` 内の横並びタブとして配置する。
 * - メインの余白クラス、 `<nav>` の下端固定、 セーフエリア margins などを整理済み。
 * - 利用規約同意ゲートと LINE 友だち追加フローティングは維持。
 */
const navBaseClass =
  "flex flex-col items-center justify-center gap-0.5 px-2 py-2 transition-colors rounded-lg min-w-[64px]";
const navActiveClass = "text-white bg-brand-500 shadow-sm";
const navInactiveClass = "text-gray-500 hover:text-brand-500 hover:bg-brand-50";

const navItems = [
  { name: "学校", path: "/school", icon: GraduationCap },
  { name: "求人", path: "/jobs", icon: Briefcase },
  { name: "課外活動", path: "/activities", icon: Users },
  { name: "コンテンツ", path: "/contents", icon: BookOpen },
  { name: "マイページ", path: "/profile", icon: User },
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen bg-[#F2F4F8] text-[#1A1C24] font-sans">
      <AppToaster />
      <AppBrowserChrome />

      <header
        className="sticky top-[var(--hugmeid-nav-top,52px)] z-40 bg-white shadow-sm"
        style={{ borderBottom: "1px solid #B9C2DB" }}
      >
        {/* 5タブの水平ナビゲーション (kakunin AppLayout の構造に合わせる) */}
        <nav className="w-full">
          <div className="flex items-center px-1 py-1">
            <div className="flex items-center flex-1 justify-around">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <ActiveNavLink
                    key={item.name}
                    href={item.path}
                    className={navBaseClass}
                    activeClassName={navActiveClass}
                    inactiveClassName={navInactiveClass}
                  >
                    <Icon size={18} />
                    <span className="text-[10px] font-medium whitespace-nowrap">{item.name}</span>
                  </ActiveNavLink>
                );
              })}
            </div>
          </div>
        </nav>
      </header>

      <main className="flex-1 overflow-x-hidden">{children}</main>

      <LegalConsentGate />
      <LineFollowFloating />
    </div>
  );
}
