"use client";

import { Navbar } from "@/components/navbar";
import { useLanguage } from "@/components/language-provider";
import { SITE } from "@/lib/site";

export const ChangelogClient = () => {
  const { t } = useLanguage();

  const releases = [
    {
      version: SITE.version,
      date: "2026",
      changes: [
        t("changelog.changes.redesign"),
        t("changelog.changes.dataLayer"),
        t("changelog.changes.import"),
        t("changelog.changes.provenance"),
        t("changelog.changes.accessibility")
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          {t("changelog.title")}
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          {t("changelog.subtitle")}
        </p>

        <div className="mt-10 space-y-10">
          {releases.map((release) => (
            <section key={release.version} className="relative border-l border-zinc-200 pl-6 dark:border-zinc-800">
              <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-zinc-400 dark:bg-zinc-600" />
              <div className="flex items-baseline gap-3">
                <h2 className="font-mono text-lg font-semibold text-zinc-900 dark:text-white">
                  v{release.version}
                </h2>
                <span className="text-sm text-zinc-500 dark:text-zinc-400">{release.date}</span>
              </div>
              <ul className="mt-4 space-y-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                {release.changes.map((change) => (
                  <li key={change} className="flex gap-2">
                    <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-zinc-400 dark:bg-zinc-600" />
                    <span>{change}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>

      <footer className="border-t border-zinc-200 bg-white px-4 py-6 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 sm:px-6">
        <div className="mx-auto max-w-3xl">
          {t("site.rights", { year: new Date().getFullYear() })}
        </div>
      </footer>
    </div>
  );
};
