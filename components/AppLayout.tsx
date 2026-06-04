"use client";

/**
 * AppLayout (v1.2)
 *
 * Hugmeid mock デザイン反映版アプリ全体シェル。
 *
 * 移植元: kakunin-main/components/AppLayout.tsx
 *   - PC: 上部スティッキーヘッダー (5 タブ + 右端スポンサー)
 *   - SP: 上部はナビ非表示 / 下部に固定ボトムナビ (5 タブ + スポンサー)
 *
 * hugmeid-web 統合差分:
 *   - useAuth().login() が Promise<...> のため async/await 対応
 *   - LoginModal の呼び出しは LoginModalHost に委譲 (AuthBoundary 経由)
 *   - AppBrowserChrome (LIFF 外ブラウザ用ナビ) を上部に保持
 *   - ActiveNavLink パターンは AppLayout 内 isActivePath() に統合
 */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap,
  Users,
  MessageCircle,
  User,
  Building2,
  BookOpen,
} from "lucide-react";
import type { ReactNode } from "react";
import { useAuth } from "@/components/AuthContext";
import { AppBrowserChrome } from "@/components/AppBrowserChrome";
import { AppToaster } from "@/components/AppToaster";

type NavItem = {
  name: string;
  path: string;
  icon: typeof GraduationCap;
  requiresAuth?: boolean;
};

const navItems: NavItem[] = [
  { name: "学校", path: "/school", icon: GraduationCap },
  { name: "課外活動", path: "/activities", icon: Users },
  { name: "記事", path: "/articles", icon: BookOpen },
  { name: "繋がり", path: "/connect", icon: MessageCircle },
  { name: "マイページ", path: "/profile", icon: User, requiresAuth: true },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoggedIn, openLoginModal } = useAuth();

  const handleAuthRequired = (path: string) => {
    if (isLoggedIn) {
      router.push(path);
    } else {
      openLoginModal();
    }
  };

  const isActivePath = (path: string) =>
    pathname === path || pathname.startsWith(path + "/");

  return (
    <div className="flex flex-col min-h-screen bg-[#FFF9FA] text-gray-800 font-sans">
      <AppToaster />
      <AppBrowserChrome />

      {/* ============================================================
          PC ヘッダー (sm 以上で表示)
         ============================================================ */}
      <nav className="sticky top-[var(--hugmeid-nav-top,0px)] z-40 bg-white/95 backdrop-blur-md border-b border-orange-100 shadow-sm hidden sm:block">
        {/* ロゴ行 */}
        <div className="flex items-center justify-center px-4 py-2 border-b border-orange-50">
          <Link href="/" prefetch={false} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center text-white font-bold text-xs shadow-sm">
              Hn
            </div>
            <div className="flex flex-col">
              <h1 className="text-base font-bold text-gray-800 tracking-tight leading-tight">
                HagNavi
              </h1>
              <p className="text-[9px] text-gray-500 tracking-wide font-light whitespace-nowrap">
                6万人の医学生で創る縁
              </p>
            </div>
          </Link>
        </div>

        {/* ナビ行 */}
        <div className="flex items-center justify-between px-2 py-1">
          <div className="flex items-center gap-0.5 flex-1 justify-center">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActivePath(item.path);
              const baseClass = `flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 transition-colors rounded-lg min-w-[64px] ${
                active
                  ? "text-orange-500 bg-orange-50"
                  : "text-gray-600 hover:text-orange-400 hover:bg-orange-50/50"
              }`;

              if (item.requiresAuth) {
                return (
                  <button
                    key={item.name}
                    onClick={() => handleAuthRequired(item.path)}
                    className={baseClass}
                  >
                    <Icon size={18} strokeWidth={active ? 2.5 : 2} />
                    <span className="text-[10px] font-medium whitespace-nowrap">
                      {item.name}
                    </span>
                  </button>
                );
              }
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  prefetch={false}
                  className={baseClass}
                >
                  <Icon size={18} strokeWidth={active ? 2.5 : 2} />
                  <span className="text-[10px] font-medium whitespace-nowrap">
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* スポンサー (右端) */}
          <Link
            href="/sponsors"
            prefetch={false}
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 transition-colors rounded-lg ml-1 ${
              isActivePath("/sponsors")
                ? "text-orange-500 bg-orange-50"
                : "text-gray-600 hover:text-orange-500 hover:bg-orange-50"
            }`}
          >
            <Building2 size={18} />
            <span className="text-[10px] font-medium whitespace-nowrap">
              スポンサー
            </span>
          </Link>
        </div>
      </nav>

      {/* ============================================================
          メインコンテンツ
         ============================================================ */}
      <main className="flex-1 overflow-x-hidden sm:pb-0 pb-20">{children}</main>

      {/* ============================================================
          SP ボトムナビゲーション (sm 未満で表示)
         ============================================================ */}
      <nav className="sm:hidden fixed bottom-[var(--hugmeid-browser-bottom,0px)] left-0 right-0 z-50 bg-white border-t border-orange-100 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] pb-safe">
        <div className="flex items-center justify-around px-2 py-2">
          {[
            ...navItems,
            { name: "スポンサー", path: "/sponsors", icon: Building2 } as NavItem,
          ].map((item) => {
            const Icon = item.icon;
            const active = isActivePath(item.path);
            const baseClass = `flex flex-col items-center justify-center gap-0.5 p-1.5 flex-1 ${
              active ? "text-orange-500" : "text-gray-400 hover:text-orange-400"
            }`;

            if (item.requiresAuth) {
              return (
                <button
                  key={item.name}
                  onClick={() => handleAuthRequired(item.path)}
                  className={baseClass}
                >
                  <Icon size={20} strokeWidth={active ? 2.5 : 2} />
                  <span className="text-[9px] font-bold">{item.name}</span>
                </button>
              );
            }
            return (
              <Link
                key={item.name}
                href={item.path}
                prefetch={false}
                className={baseClass}
              >
                <Icon size={20} strokeWidth={active ? 2.5 : 2} />
                <span className="text-[9px] font-bold">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
