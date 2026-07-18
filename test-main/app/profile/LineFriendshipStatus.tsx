"use client";

import { useEffect, useState } from "react";
import { getLineFriendship, requestLineFriendship } from "@/lib/liff/client";

export function LineFriendshipStatus() {
  const [state, setState] = useState<"loading" | "friend" | "not-friend" | "unavailable">("loading");
  const refresh = async () => { try { const result = await getLineFriendship(); setState(result === null ? "unavailable" : result ? "friend" : "not-friend"); } catch { setState("unavailable"); } };
  useEffect(() => { void refresh(); }, []);
  return <div className="bg-white rounded-2xl border p-4"><h3 className="font-bold">LINE友だち状態</h3><p className="text-sm text-gray-500 mt-1">{state === "loading" ? "確認中..." : state === "friend" ? "友だち追加済み" : state === "not-friend" ? "未追加" : "この環境では確認できません"}</p>{state === "not-friend" ? <button onClick={() => void requestLineFriendship().then(refresh)} className="mt-3 rounded-full bg-[#06C755] text-white px-4 py-2 text-sm font-bold">友だち追加</button> : null}{state === "unavailable" ? <button onClick={() => void refresh()} className="mt-3 text-sm text-orange-600">再確認</button> : null}</div>;
}
