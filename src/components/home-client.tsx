"use client";

import Link from "next/link";
import Image from "next/image";
import { Coffee, Dna, Github, Linkedin, LineChart, Mail, MessageCircle, RefreshCw } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Dashboard } from "@/components/dashboard/dashboard";
import { ContactForm } from "@/components/contact-form";
import { HeroGlobe } from "@/components/hero-globe";
import { computeHaplogroupDistribution } from "@/lib/stats";
import { GROUPS, type GroupSlug } from "@/lib/groups";
import { SITE } from "@/lib/site";
import { useLanguage } from "@/components/language-provider";
import type { GroupResponse } from "@/types/genetics";

type HomeClientProps = {
  initialGroup: GroupSlug;
  initialData: GroupResponse;
};

export const HomeClient = ({ initialGroup, initialData }: HomeClientProps) => {
  const { t, formatDate, formatNumber } = useLanguage();

  const topHaplogroup = computeHaplogroupDistribution(initialData.samples)[0];
  const updatedAtDate = new Date(initialData.timestamp);
  const updatedAtLabel = Number.isNaN(updatedAtDate.getTime())
    ? t("stats.awaitingSync")
    : formatDate(updatedAtDate);

  const stats = [
    { label: t("stats.groupsTracked"), value: formatNumber(GROUPS.length) },
    { label: t("stats.samplesIndexed"), value: formatNumber(initialData.sampleSize) },
    {
      label: t("stats.topHaplogroup"),
      value: topHaplogroup ? `${topHaplogroup.haplogroup} · ${topHaplogroup.percentage}%` : "—"
    },
    { label: t("stats.lastUpdated"), value: updatedAtLabel }
  ];

  const features = [
    {
      icon: Dna,
      title: t("features.explore.title"),
      body: t("features.explore.body")
    },
    {
      icon: LineChart,
      title: t("features.compare.title"),
      body: t("features.compare.body")
    },
    {
      icon: RefreshCw,
      title: t("features.current.title"),
      body: t("features.current.body")
    }
  ];

  const profiles = [
    t("contact.profiles.developers"),
    t("contact.profiles.geneticists"),
    t("contact.profiles.bioinformaticians"),
    t("contact.profiles.uxUiDesigners"),
    t("contact.profiles.dataScientists"),
    t("contact.profiles.physicians"),
    t("contact.profiles.students"),
    t("contact.profiles.openSource")
  ];

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Navbar />

      <main>
        {/* Purpose / explainer */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-blue-50/80 to-transparent dark:from-zinc-900/60" />
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-8">
              {/* Text */}
              <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
                {/* <Image
                  src="/assets/logo/logo.png"
                  alt=""
                  width={88}
                  height={88}
                  priority
                  className="h-20 w-20 rounded-full object-contain"
                /> */}
                <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-zinc-900 sm:text-5xl dark:text-white">
                  {t("hero.title")}
                </h1>
                <p className="mt-5 max-w-xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-300">
                  {t("hero.description")}
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                  <Link
                    href="#atlas"
                    className="inline-flex h-11 items-center rounded-full bg-blue-600 dark:bg-white dark:text-zinc-900 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 dark:hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
                  >
                    {t("hero.exploreAtlas")}
                  </Link>
                  <Link
                    href="/docs/api"
                    className="inline-flex h-11 items-center rounded-full border border-zinc-300 px-6 text-sm font-semibold text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:text-white dark:focus-visible:ring-offset-zinc-950"
                  >
                    {t("hero.browseApi")}
                  </Link>
                </div>
              </div>

              {/* Globe */}
              <div className="flex justify-center lg:justify-end">
                <HeroGlobe />
              </div>
            </div>
          </div>
        </section>

        {/* What you can do */}
        <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-3">
            {features.map(({ icon: Icon, title, body }) => (
              <div key={title}>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-zinc-800 dark:text-zinc-100">
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <h2 className="mt-4 text-base font-semibold text-zinc-900 dark:text-white">
                  {title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Live stats */}
        <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-200 dark:border-zinc-800 dark:bg-zinc-800 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="bg-white px-5 py-6 dark:bg-zinc-900">
                <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  {stat.label}
                </dt>
                <dd className="mt-2 text-xl font-semibold text-zinc-900 dark:text-white">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Atlas */}
        <section id="atlas" className="scroll-mt-20 border-t border-zinc-200 bg-white py-14 dark:border-zinc-800 dark:bg-zinc-900/40">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-8">
              <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                {t("dashboard.atlasTitle")}
              </h2>
              <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                {t("dashboard.atlasDescription")}
              </p>
            </div>
            <Dashboard initialGroup={initialGroup} initialData={initialData} />
          </div>
        </section>

        {/* Contact — join the adventure */}
        <section
          id="contact"
          className="scroll-mt-20 border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/40"
        >
          <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
            <div className="grid gap-12 lg:grid-cols-2">
              <div>
                <h2 className="text-3xl font-bold leading-tight tracking-tight text-zinc-900 sm:text-4xl dark:text-white">
                  {t("contact.title")}
                </h2>
                <p className="mt-4 text-zinc-600 dark:text-zinc-400">
                  {t("contact.description")}
                </p>

                <p className="mt-8 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  {t("contact.lookingFor")}
                </p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {profiles.map((profile) => (
                    <li
                      key={profile}
                      className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-sm text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300"
                    >
                      {profile}
                    </li>
                  ))}
                </ul>

                <div className="mt-8 flex items-center gap-3">
                  <a
                    href={SITE.social.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
                  >
                    <Github className="h-5 w-5" aria-hidden />
                  </a>
                  <a
                    href={SITE.social.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
                  >
                    <Linkedin className="h-5 w-5" aria-hidden />
                  </a>
                  <a
                    href={SITE.social.discord}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Discord"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden />
                  </a>
                  <a
                    href={`mailto:${SITE.contactEmail}`}
                    aria-label="Email"
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
                  >
                    <Mail className="h-5 w-5" aria-hidden />
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-6 dark:border-zinc-800 dark:bg-zinc-900/60 sm:p-8">
                <ContactForm />
              </div>
            </div>
          </div>
        </section>

        {/* Support — buy me a coffee */}
        <section className="border-t border-zinc-200 dark:border-zinc-800">
          <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
              <Coffee className="h-7 w-7" aria-hidden />
            </span>
            <h2 className="mt-6 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
              {t("support.tag")}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-zinc-600 dark:text-zinc-400">
              {t("support.body")}
            </p>
            <a
              href={SITE.supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-amber-400 px-7 text-sm font-semibold text-zinc-900 shadow-sm transition hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
            >
              {t("support.button")}
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-10 md:grid-cols-[1.5fr,1fr,1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <Image
                  src="/assets/logo/logo.png"
                  alt=""
                  width={36}
                  height={36}
                  className="h-9 w-9 rounded-full object-contain dark:bg-white/5"
                />
                <span className="text-base font-semibold tracking-tight text-zinc-900 dark:text-white">
                  {t("site.name")}
                </span>
              </div>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {t("site.description")}
              </p>
              <div className="mt-5 flex items-center gap-3">
                <a href={SITE.social.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
                  <Github className="h-5 w-5" aria-hidden />
                </a>
                <a href={SITE.social.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
                  <Linkedin className="h-5 w-5" aria-hidden />
                </a>
                <a href={SITE.social.discord} target="_blank" rel="noopener noreferrer" aria-label="Discord" className="text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
                  <MessageCircle className="h-5 w-5" aria-hidden />
                </a>
                <a href={`mailto:${SITE.contactEmail}`} aria-label="Email" className="text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
                  <Mail className="h-5 w-5" aria-hidden />
                </a>
              </div>
            </div>

            <nav aria-label="Footer" className="text-sm">
              <p className="font-semibold text-zinc-900 dark:text-white">{t("navigation.home")}</p>
              <ul className="mt-3 space-y-2">
                <li><Link href="/" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">{t("navigation.home")}</Link></li>
                <li><Link href="/#atlas" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">{t("navigation.atlas")}</Link></li>
                <li><Link href="/docs/api" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">{t("navigation.api")}</Link></li>
                <li><Link href="/#contact" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">{t("navigation.contact")}</Link></li>
              </ul>
            </nav>

            <nav aria-label="Legal" className="text-sm">
              <p className="font-semibold text-zinc-900 dark:text-white">{t("navigation.resources")}</p>
              <ul className="mt-3 space-y-2">
                <li><Link href="/legal#privacy" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">{t("navigation.privacy")}</Link></li>
                <li><Link href="/legal#terms" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">{t("navigation.legal")}</Link></li>
                <li><Link href="/changelog" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">{t("navigation.changelog")}</Link></li>
              </ul>
            </nav>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-zinc-200 pt-6 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400 sm:flex-row">
            <p>{t("site.rights", { year: new Date().getFullYear() })}</p>
            <p className="flex items-center gap-3">
              <span>{t("common.sources")}</span>
              <span aria-hidden>·</span>
              <Link href="/changelog" className="font-mono transition hover:text-zinc-900 dark:hover:text-white">
                v{SITE.version}
              </Link>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
