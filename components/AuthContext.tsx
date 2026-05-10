"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { MeDto } from "@/lib/auth/types";
import { getLiffIdToken, initLiff, loginWithLiff, logoutFromLiff, type LiffState } from "@/lib/liff/client";

type AuthContextType = {
  isLoggedIn: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
  isLoginModalOpen: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  hydrated: boolean;
  initializing: boolean;
  error: string | null;
  me: MeDto | null;
  isLiffInClient: boolean;
  canShare: boolean;
  canClose: boolean;
  refreshMe: () => Promise<void>;
};

type ApiMeResponse = { ok: true; item: MeDto } | { ok: false; error: { code: string; message: string } };

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function fetchMe() {
  const response = await fetch("/api/me", { cache: "no-store" });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("プロフィールの取得に失敗しました");
  const data = (await response.json()) as ApiMeResponse;
  if (!data.ok) throw new Error(data.error.message);
  return data.item;
}

async function createLineSession(idToken: string) {
  const response = await fetch("/api/auth/line/session", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  const data = (await response.json()) as ApiMeResponse;
  if (!response.ok || !data.ok) {
    throw new Error(data.ok ? "LINEセッションの作成に失敗しました" : data.error.message);
  }
  return data.item;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<MeDto | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [liffState, setLiffState] = useState<LiffState>({
    isConfigured: false,
    isInClient: false,
    isLoggedIn: false,
    canShare: false,
    canClose: false,
  });

  const refreshMe = useCallback(async () => {
    const nextMe = await fetchMe();
    setMe(nextMe);
  }, []);

  const login = useCallback(async () => {
    setError(null);
    const state = await initLiff();
    setLiffState(state);

    if (state.isConfigured) {
      if (!state.isLoggedIn) {
        await loginWithLiff();
        return;
      }
      const idToken = await getLiffIdToken();
      if (!idToken) throw new Error("LINE ID token を取得できませんでした");
      setMe(await createLineSession(idToken));
      setIsLoginModalOpen(false);
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      setMe(await createLineSession("__HUGMEID_DEV_MOCK_ID_TOKEN__"));
      setIsLoginModalOpen(false);
      return;
    }

    throw new Error("LIFF ID が設定されていません。");
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/line/session", { method: "DELETE" });
    await logoutFromLiff().catch(() => undefined);
    setMe(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setInitializing(true);
      setError(null);
      try {
        const state = await initLiff();
        if (cancelled) return;
        setLiffState(state);

        if (state.isConfigured && state.isLoggedIn) {
          const currentMe = await fetchMe();
          if (currentMe) {
            setMe(currentMe);
          } else {
            const idToken = await getLiffIdToken();
            if (idToken) setMe(await createLineSession(idToken));
          }
        } else {
          setMe(await fetchMe());
        }
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "認証状態の確認に失敗しました");
      } finally {
        if (!cancelled) {
          setHydrated(true);
          setInitializing(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      isLoggedIn: Boolean(me),
      openLoginModal: () => setIsLoginModalOpen(true),
      closeLoginModal: () => setIsLoginModalOpen(false),
      isLoginModalOpen,
      login,
      logout,
      hydrated,
      initializing,
      error,
      me,
      isLiffInClient: liffState.isInClient,
      canShare: liffState.canShare,
      canClose: liffState.canClose,
      refreshMe,
    }),
    [error, hydrated, initializing, isLoginModalOpen, liffState.canClose, liffState.canShare, liffState.isInClient, login, logout, me, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
