"use client";

import Link from "next/link";
import { Megaphone, Tag } from "lucide-react";
import type { ReactNode } from "react";

/**
 * kakunin AppLayout のスポンサー枠を移植: ヘッダー直下 / フィード内 / 詳細インフィードの 3 種類を使い分ける。
 * Sponsor / キャンペーン / アフィリエイト枠を統一した "Megaphone + Sponsored" 形式で見せる。
 */

type AdBannerSize = "header" | "feed" | "inline";

const SIZES: Record<AdBannerSize, { container: string; title: string; sub: string; cta: string }> = {
  header: {
    container: "bg-brand-50 border-b border-brand-light p-3 flex items-center gap-3",
    title: "text-[10px] text-brand-700 font-bold uppercase tracking-wider",
    sub: "text-sm font-bold text-gray-800 truncate",
    cta: "text-brand-700 text-xs font-bold underline shrink-0",
  },
  feed: {
    container: "bg-white rounded-2xl border border-brand-light p-4 flex items-center gap-3",
    title: "text-[10px] text-brand-700 font-bold uppercase tracking-wider",
    sub: "text-sm font-bold text-gray-800",
    cta: "text-brand-700 text-xs font-bold underline shrink-0",
  },
  inline: {
    container: "my-5 bg-brand-50/80 border border-brand-light rounded-xl p-3 flex items-center gap-3",
    title: "text-[10px] text-brand-700 font-bold uppercase tracking-wider",
    sub: "text-sm font-bold text-gray-800",
    cta: "text-brand-700 text-xs font-bold underline shrink-0",
  },
};

export function AdBanner({
  size = "header",
  href,
  badge = "Sponsored",
  name,
  description,
  icon = "megaphone",
}: {
  size?: AdBannerSize;
  href: string;
  badge?: string;
  name: string;
  description?: string;
  icon?: "megaphone" | "tag";
}) {
  if (!href || !name) return null;
  const styles = SIZES[size];
  const Icon: ReactNode = icon === "tag" ? <Tag className="text-brand-700 shrink-0" size={size === "header" ? 20 : 16} /> : <Megaphone className="text-brand-700 shrink-0" size={size === "header" ? 20 : 16} />;
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer" className={styles.container + " hover:bg-brand-100 transition-colors"}>
      {Icon}
      <div className="flex-1 overflow-hidden">
        <p className={styles.title}>{badge}</p>
        <p className={styles.sub}>{name}</p>
        {description ? <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{description}</p> : null}
      </div>
      <span className={styles.cta}>詳細へ</span>
    </Link>
  );
}
