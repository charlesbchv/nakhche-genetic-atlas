"use client";

import { Navbar } from "@/components/navbar";
import { useLanguage } from "@/components/language-provider";
import { SITE } from "@/lib/site";

export const LegalClient = () => {
  const { t, formatDate } = useLanguage();

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          {t("legal.title")}
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          {t("legal.lastUpdated", { date: formatDate(new Date(), { month: "long", year: "numeric" }) })}
        </p>

        <section id="privacy" className="mt-12 scroll-mt-20">
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">
            {t("legal.privacyTitle")}
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <p>{t("legal.privacyP1")}</p>
            <p>
              {t("legal.privacyP2")}{" "}
              <a
                href={`mailto:${SITE.contactEmail}`}
                className="text-zinc-900 underline dark:text-white"
              >
                {SITE.contactEmail}
              </a>
              .
            </p>
          </div>
        </section>

        <section id="terms" className="mt-12 scroll-mt-20">
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">
            {t("legal.noticeTitle")}
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            <p>{t("legal.noticeP1")}</p>
            <p>{t("legal.noticeP2")}</p>
            <p>{t("legal.noticeP3")}</p>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 bg-white px-4 py-6 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 sm:px-6">
        <div className="mx-auto max-w-3xl">
          {t("site.rights", { year: new Date().getFullYear() })}
        </div>
      </footer>
    </div>
  );
};
