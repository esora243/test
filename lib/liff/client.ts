"use client";

import type { Liff } from "@line/liff";

let liffPromise: Promise<Liff> | null = null;
let initPromise: Promise<LiffState> | null = null;

export type LiffState = {
  isConfigured: boolean;
  isInClient: boolean;
  isLoggedIn: boolean;
  canShare: boolean;
  canClose: boolean;
};

async function loadLiff() {
  if (!liffPromise) {
    liffPromise = import("@line/liff").then((module) => module.default);
  }
  return liffPromise;
}

export async function initLiff(): Promise<LiffState> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const liffId = process.env.NEXT_PUBLIC_LIFF_ID;
    if (!liffId) {
      return { isConfigured: false, isInClient: false, isLoggedIn: false, canShare: false, canClose: false };
    }

    const liff = await loadLiff();
    if (!liff.isInClient() && !liff.isLoggedIn()) {
      await liff.init({ liffId });
    } else {
      await liff.init({ liffId });
    }

    const isInClient = liff.isInClient();
    return {
      isConfigured: true,
      isInClient,
      isLoggedIn: liff.isLoggedIn(),
      canShare: typeof liff.shareTargetPicker === "function" && liff.isApiAvailable("shareTargetPicker"),
      canClose: isInClient,
    };
  })();

  return initPromise;
}

export async function loginWithLiff() {
  const liff = await loadLiff();
  liff.login({ redirectUri: window.location.href });
}

export async function logoutFromLiff() {
  const liff = await loadLiff();
  if (liff.isLoggedIn()) {
    liff.logout();
  }
}

export async function getLiffIdToken() {
  const liff = await loadLiff();
  return liff.getIDToken();
}

export async function shareCurrentPage() {
  const liff = await loadLiff();
  if (!liff.isApiAvailable("shareTargetPicker")) return false;
  await liff.shareTargetPicker([
    {
      type: "text",
      text: `${document.title}\n${window.location.href}`,
    },
  ]);
  return true;
}

export async function closeLiffWindow() {
  const liff = await loadLiff();
  if (liff.isInClient()) {
    liff.closeWindow();
    return true;
  }
  return false;
}
