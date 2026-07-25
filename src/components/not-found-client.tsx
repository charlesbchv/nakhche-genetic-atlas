"use client";

import Link from "next/link";
import { useLanguage } from "@/components/language-provider";

export const NotFoundClient = () => {
  const { t } = useLanguage();

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 px-6 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-600 dark:text-zinc-100">
          404
        </p>
        <h1 className="mt-3 text-xl font-semibold text-zinc-900 dark:text-white">
          {t("errors.pageNotFound")}
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {t("errors.pageNotFoundDesc")}
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-blue-600 dark:bg-white dark:text-zinc-900 px-5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 dark:hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
        >
          {t("errors.backToAtlas")}
        </Link>
      </div>
    </div>
  );
};
