"use client";

import Link from "next/link";
import { X, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";

/**
 * kakunin の記事ページ内フローティングバナー (横帯 / ×で閉じる / localStorageで次回抑止) を移植。
 * デフォルトは `LINE 公式アカウントのご案内` を表示する。
 */

const STORAGE_KEY = "hugmeid.floatingBanner.dismissed";

export function FloatingBanner({
  storageKey = STORAGE_KEY,
  href = "https://line.me/R/ti/p/@hugmeid",
  badge = "PR",
  message = "医学生向け LINE 公式アカウント。最新求人・学費をリアルタイムで受け取りませんか？",
  ctaLabel = "友だち追加",
}: {
  storageKey?: string;
  href?: string;
  badge?: string;
  message?: string;
  ctaLabel?: string;
}) {
  const [visible, setVisible] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
    try {
      if (window.localStorage.getItem(storageKey) === "1") {
        setVisible(false);
      }
    } catch {
      // localStorage 不在 (Safari private 等) → 表示状態を維持.
    }
  }, [storageKey]);

  if (!hydrated || !visible) return null;

  return (
    <div className="bg-brand-700 text-white shadow-lg">
      <div className="max-w-lg mx-auto flex items-center gap-3 px-4 py-2.5 text-xs">
        <span className="bg-brand-500 text-white font-bold tracking-wider text-[10px] px-2 py-0.5 rounded">{badge}</span>
        <p className="flex-1 leading-snug">{message}</p>
        <Link href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 font-bold text-white hover:text-brand-200 transition-colors">
          {ctaLabel}
          <ChevronRight size={14} />
        </Link>
        <button
          onClick={() => {
            setVisible(false);
            try {
              window.localStorage.setItem(storageKey, "1");
            } catch {
              /* noop */
            }
          }}
          aria-label="バナーを閉じる"
          className="p-1 rounded hover:bg-white/10"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
