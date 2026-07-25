"use client";

import { useLanguage } from "@/components/language-provider";

export default function Loading() {
  const { t } = useLanguage();

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 dark:bg-zinc-950">
      <div className="flex flex-col items-center gap-4" role="status" aria-live="polite">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-zinc-300 border-t-blue-600 dark:border-zinc-700 dark:border-t-zinc-300" />
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("errors.loadingAtlas")}</p>
      </div>
    </div>
  );
}
