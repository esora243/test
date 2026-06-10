"use client";

import { useEffect, useState } from "react";

type LiffChromeState = {
  isInClient: boolean;
  canShare: boolean;
  canClose: boolean;
};

// ヘッダー・フッターを削除したため、ブラウザ時の余白(Offset)も0pxにして隙間を防ぎます
const chromeOffsets = {
  liff: { navTop: "0px", browserBottom: "0px" },
  browser: { navTop: "0px", browserBottom: "0px" },
} as const;

function hasLiffSignal() {
  if (typeof window === "undefined") return false;
  if (/Line\//i.test(window.navigator.userAgent)) return true;
  const params = new URLSearchParams(window.location.search);
  return params.has("access_token") || params.has("lineAppVersion") || (params.has("code") && params.has("state"));
}

function setBrowserChromeOffsets(isInClient: boolean) {
  const offsets = isInClient ? chromeOffsets.liff : chromeOffsets.browser;
  document.documentElement.style.setProperty("--hugmeid-nav-top", offsets.navTop);
  document.documentElement.style.setProperty("--hugmeid-browser-bottom", offsets.browserBottom);
}

export function AppBrowserChrome() {
  const [liffState, setLiffState] = useState<LiffChromeState>({ isInClient: false, canShare: false, canClose: false });

  useEffect(() => {
    let cancelled = false;

    async function detectLiffChrome() {
      if (!hasLiffSignal()) {
        setBrowserChromeOffsets(false);
        return;
      }
      try {
        const { initLiff } = await import("@/lib/liff/client");
        const state = await initLiff();
        if (!cancelled) {
          setLiffState({ isInClient: state.isInClient, canShare: state.canShare, canClose: state.canClose });
          setBrowserChromeOffsets(state.isInClient);
        }
      } catch {
        if (!cancelled) setBrowserChromeOffsets(false);
      }
    }

    void detectLiffChrome();
    return () => {
      cancelled = true;
    };
  }, []);

  // UI部分（黒いヘッダー・フッター）を削除し、常に何も描画しないようにします
  return null;
}