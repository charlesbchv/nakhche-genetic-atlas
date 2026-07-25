"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { useLanguage } from "@/components/language-provider";

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function Error({ error, reset }: ErrorProps) {
  const { t } = useLanguage();

  useEffect(() => {
    console.error("[app] route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 px-6 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 dark:bg-rose-950/60">
          <AlertTriangle className="h-6 w-6 text-rose-600 dark:text-rose-400" aria-hidden />
        </div>
        <h1 className="mt-5 text-xl font-semibold text-zinc-900 dark:text-white">
          {t("errors.somethingWentWrong")}
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {t("errors.pageFailed")}
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-zinc-400 dark:text-zinc-500">
            {t("errors.ref", { digest: error.digest })}
          </p>
        )}
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-blue-600 dark:bg-white dark:text-zinc-900 px-5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 dark:hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
        >
          {t("common.tryAgain")}
        </button>
      </div>
    </div>
  );
}
