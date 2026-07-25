import Link from "next/link";
import Image from "next/image";
import { Coffee, Dna, Github, Linkedin, LineChart, Mail, MessageCircle, RefreshCw } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Dashboard } from "@/components/dashboard/dashboard";
import { ContactForm } from "@/components/contact-form";
import { HeroGlobe } from "@/components/hero-globe";
import { ensureSeedData, getGroupData } from "@/lib/services/genetics";
import { computeHaplogroupDistribution } from "@/lib/stats";
import { GROUP_LOOKUP, GROUPS, type GroupSlug } from "@/lib/groups";
import { SITE, CONTACT_PROFILES } from "@/lib/site";

type PageProps = {
  searchParams?: Record<string, string | string[] | undefined>;
};

const resolveGroup = (groupParam?: string | string[]): GroupSlug => {
  if (!groupParam) {
    return "chechen";
  }
  const candidate = Array.isArray(groupParam) ? groupParam[0] : groupParam;
  if (candidate && candidate in GROUP_LOOKUP) {
    return candidate as GroupSlug;
  }
  return "chechen";
};

const FEATURES = [
  {
    icon: Dna,
    title: "Explore lineages",
    body: "Browse participant-level Y-DNA records with haplogroup classification, paternal ancestry, and regional context."
  },
  {
    icon: LineChart,
    title: "Compare the data",
    body: "Visualize haplogroup frequencies and averaged STR marker trends across each Nakh project at a glance."
  },
  {
    icon: RefreshCw,
    title: "Keep it current",
    body: "Refresh from public FamilyTreeDNA projects, or import a member CSV export when a project is private."
  }
];

const Page = async ({ searchParams }: PageProps) => {
  const group = resolveGroup(searchParams?.group);
  await ensureSeedData();

  const initialData = await getGroupData(group);
  const topHaplogroup = computeHaplogroupDistribution(initialData.samples)[0];

  const updatedAtDate = new Date(initialData.timestamp);
  const updatedAtLabel = Number.isNaN(updatedAtDate.getTime())
    ? "Awaiting first sync"
    : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(
        updatedAtDate
      );

  const stats = [
    { label: "Groups tracked", value: GROUPS.length.toString() },
    { label: "Samples indexed", value: initialData.sampleSize.toLocaleString() },
    {
      label: "Top haplogroup",
      value: topHaplogroup ? `${topHaplogroup.haplogroup} · ${topHaplogroup.percentage}%` : "—"
    },
    { label: "Last updated", value: updatedAtLabel }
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
                <Image
                  src="/assets/logo/logo.png"
                  alt=""
                  width={88}
                  height={88}
                  priority
                  className="h-20 w-20 rounded-full object-contain"
                />
                <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-zinc-900 sm:text-5xl dark:text-white">
                  Mapping the Y-DNA lineage of the Nakh peoples
                </h1>
                <p className="mt-5 max-w-xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-300">
                  The Nakh Genetic Atlas gathers and visualizes paternal (Y-DNA) haplogroup data for
                  the Chechen, Ingush, and Tushin peoples, drawn from public FamilyTreeDNA projects.
                  It turns scattered genetic records into a clear picture of how lineages and STR
                  markers are distributed across the region.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                  <Link
                    href="#atlas"
                    className="inline-flex h-11 items-center rounded-full bg-blue-600 dark:bg-white dark:text-zinc-900 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 dark:hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
                  >
                    Explore the atlas
                  </Link>
                  <Link
                    href="/docs/api"
                    className="inline-flex h-11 items-center rounded-full border border-zinc-300 px-6 text-sm font-semibold text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:text-white dark:focus-visible:ring-offset-zinc-950"
                  >
                    Browse the API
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
            {FEATURES.map(({ icon: Icon, title, body }) => (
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
                The atlas
              </h2>
              <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                Live haplogroup distributions, marker trends, and participant records — one project
                at a time.
              </p>
            </div>
            <Dashboard initialGroup={group} initialData={initialData} />
          </div>
        </section>

        {/* Support — buy me a coffee */}
        <section className="border-t border-zinc-200 dark:border-zinc-800">
          <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
              <Coffee className="h-7 w-7" aria-hidden />
            </span>
            <h2 className="mt-6 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
              Enjoying this project?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-zinc-600 dark:text-zinc-400">
              The Nakh Genetic Atlas is built and maintained with genuine passion, on personal time.
              Every contribution helps cover the servers, keeps the data flowing, and funds new
              features. If it&apos;s useful to you, a coffee goes a long way.
            </p>
            <a
              href={SITE.supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-amber-400 px-7 text-sm font-semibold text-zinc-900 shadow-sm transition hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
            >
              ☕ Buy me a coffee
            </a>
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
                  Let&apos;s build the future of genetics together
                </h2>
                <p className="mt-4 text-zinc-600 dark:text-zinc-400">
                  This atlas is an open, collaborative effort. Whether you want to join the team,
                  contribute code, propose a scientific collaboration, report a bug, or simply share
                  an idea — we&apos;d love to hear from you.
                </p>

                <p className="mt-8 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Who we&apos;re looking for
                </p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {CONTACT_PROFILES.map((profile) => (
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
                  {SITE.name}
                </span>
              </div>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {SITE.description}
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
              <p className="font-semibold text-zinc-900 dark:text-white">Navigate</p>
              <ul className="mt-3 space-y-2">
                <li><Link href="/" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">Home</Link></li>
                <li><Link href="/#atlas" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">Atlas</Link></li>
                <li><Link href="/docs/api" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">API</Link></li>
                <li><Link href="/#contact" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">Contact</Link></li>
              </ul>
            </nav>

            <nav aria-label="Legal" className="text-sm">
              <p className="font-semibold text-zinc-900 dark:text-white">Resources</p>
              <ul className="mt-3 space-y-2">
                <li><Link href="/legal#privacy" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">Privacy policy</Link></li>
                <li><Link href="/legal#terms" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">Legal notice</Link></li>
                <li><Link href="/changelog" className="text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">Changelog</Link></li>
              </ul>
            </nav>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-zinc-200 pt-6 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400 sm:flex-row">
            <p>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</p>
            <p className="flex items-center gap-3">
              <span>Sources: FamilyTreeDNA public projects</span>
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

export default Page;
