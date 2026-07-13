// Shared banner for domains that editors can inspect but cannot mutate.
export function ViewOnlyBanner({ domain }: { domain: string }) {
  return (
    <div className="mb-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
      <p>
        <span className="font-semibold">閲覧のみ</span> — {domain}
        の編集は管理責任者が行います。編集メンバーは内容のみ確認できます。
      </p>
    </div>
  );
}
