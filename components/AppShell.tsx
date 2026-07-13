import Link from "next/link";
import { BookOpen, Briefcase, GraduationCap, User, Users } from "lucide-react";
import type { ReactNode } from "react";
import { ActiveNavLink } from "@/components/ActiveNavLink";
import { AppBrowserChrome } from "@/components/AppBrowserChrome";
import { AppToaster } from "@/components/AppToaster";

const navBaseClass =
  "flex flex-col items-center justify-center gap-0.5 px-2 py-1 transition-colors rounded-lg min-w-[60px]";
const navActiveClass = "text-orange-500 bg-orange-50";
const navInactiveClass = "text-gray-600 hover:text-orange-400 hover:bg-orange-50/50";

const navItems = [
  { name: "学校", path: "/school", icon: GraduationCap },
  { name: "求人", path: "/jobs", icon: Briefcase },
  { name: "課外活動", path: "/activities", icon: Users },
  { name: "コンテンツ", path: "/contents", icon: BookOpen },
  { name: "マイページ", path: "/profile", icon: User },
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen bg-[#FFF9FA] text-gray-800 font-sans">
      <AppToaster />
      <AppBrowserChrome />

      <header className="sticky top-[var(--hugmeid-nav-top,52px)] z-40 bg-white/95 backdrop-blur-md border-b border-orange-100 shadow-sm">
        <div className="flex items-center justify-center px-4 py-2">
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

      </header>

      <nav className="fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-orange-100 pb-[env(safe-area-inset-bottom)]">
          <div className="max-w-lg mx-auto flex items-center justify-around px-1 py-1">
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
      </nav>

      <main className="flex-1 overflow-x-hidden pb-16">{children}</main>
    </div>
  );
}
