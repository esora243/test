"use client";

/**
 * SchoolSyllabusTab (v1.2)
 *
 * シラバスタブのプレゼンター。
 *  - 大学公式シラバスの外部リンクを開く案内パネルのみを表示。
 *  - URL は siteConfig.syllabusUrl から取得 (環境変数 NEXT_PUBLIC_SYLLABUS_URL)。
 *  - 未設定時は浜松医科大の公開シラバスシステムをフォールバックリンクとして表示。
 */

import { ClipboardList, ExternalLink } from "lucide-react";
import { siteConfig } from "@/lib/site";

const FALLBACK_SYLLABUS_URL = "https://lcu.hama-med.ac.jp/lcu-web/SC_06001B00_21";

export function SchoolSyllabusTab() {
  const url = siteConfig.syllabusUrl || FALLBACK_SYLLABUS_URL;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="bg-white p-8 sm:p-12 rounded-2xl border border-gray-100 shadow-sm text-center">
        <div className="w-20 h-20 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-5">
          <ClipboardList size={36} strokeWidth={2} />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-3">公式シラバスシステム</h3>
        <p className="text-sm text-gray-500 mb-8 leading-relaxed font-medium">
          大学のセキュリティ設定により、アプリ内での直接表示が制限されています。
          <br className="hidden sm:block" />
          以下のボタンから、安全なブラウザの別タブでシラバスを開いてください。
        </p>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-[#4e72ba] text-white rounded-xl font-bold shadow-sm hover:bg-blue-700 transition-colors w-full sm:w-auto text-sm"
        >
          シラバスシステムを開く <ExternalLink size={18} />
        </a>
      </div>
    </div>
  );
}
