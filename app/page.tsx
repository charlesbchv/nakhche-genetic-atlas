import Link from "next/link";
import { Suspense } from "react";
import { Header } from "@/components/header";
import { Sidebar } from "@/components/sidebar";
import { Dashboard } from "@/components/dashboard/dashboard";
import { ensureSeedData, getGroupData, getGroupStats } from "@/lib/services/genetics";
import { GROUP_LOOKUP, GROUPS, type GroupSlug } from "@/lib/groups";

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

const Page = async ({ searchParams }: PageProps) => {
  const group = resolveGroup(searchParams?.group);
  await ensureSeedData();

  const [initialData, initialStats] = await Promise.all([
    getGroupData(group),
    getGroupStats(group)
  ]);

  const heroGroup = GROUP_LOOKUP[group];
  const topHaplogroup = initialStats.haplogroupDistribution[0];
  const updatedAtDate = new Date(initialData.timestamp);
  const updatedAtLabel = Number.isNaN(updatedAtDate.getTime())
    ? "Awaiting first refresh"
    : new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        year: "numeric"
      }).format(updatedAtDate);

  const markerSet = new Set<string>();
  initialData.samples.forEach((sample) => {
    Object.keys(sample.markers ?? {}).forEach((marker) => markerSet.add(marker));
  });
  const markerCount = markerSet.size;

  const heroGroupTitle = heroGroup?.title ?? "Chechen (Noahcho) Project";
  const heroGroupSubtitle =
    heroGroup?.subtitle ??
    "Explore Y-DNA lineages drawn from public FamilyTreeDNA projects.";

  return (
    <div className="grid min-h-screen grid-rows-[auto,1fr,auto] bg-slate-100 dark:bg-slate-950">
      <Header />
      <div className="flex">
        <Suspense
          fallback={
            <aside className="hidden w-64 border-r border-white/60 bg-white/70 p-6 shadow-sm backdrop-blur-lg dark:border-slate-900 dark:bg-slate-900/60 max-lg:hidden">
              <div className="h-4 w-32 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800" />
              <div className="mt-4 space-y-2">
                <div className="h-3 w-24 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800" />
                <div className="h-3 w-28 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800" />
                <div className="h-3 w-20 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800" />
              </div>
            </aside>
          }
        >
          <Sidebar />
        </Suspense>
        <main className="flex flex-1 flex-col overflow-y-auto">
          <section className="relative overflow-hidden px-6 pb-28 pt-16 sm:px-10">
            <div className="absolute inset-0 -z-10">
              <div className="absolute inset-0 bg-gradient-to-br from-white via-blue-50/70 to-slate-100 opacity-95 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900" />
              <div className="absolute -left-32 top-8 h-72 w-72 rounded-full bg-sky-200/60 blur-3xl dark:bg-sky-500/20" />
              <div className="absolute -bottom-28 right-[-120px] h-96 w-96 rounded-full bg-indigo-200/60 blur-3xl dark:bg-indigo-500/20" />
            </div>
            <div className="mx-auto flex max-w-5xl flex-col items-center text-center lg:items-start lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-blue-700 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/60 dark:text-blue-300">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                Currently spotlighting {heroGroupTitle}
              </span>
              <h1 className="mt-6 text-4xl font-bold leading-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
                Mapping the Y-DNA lineage of the Nakh peoples
              </h1>
              <p className="mt-5 max-w-3xl text-lg text-slate-600 dark:text-slate-300">
                Dive into a living atlas of Chechen, Ingush, and Tushin haplogroups. Monitor project
                refreshes, compare marker trends, and export data from a single command center.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
                <Link
                  className="inline-flex items-center rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:bg-blue-500 dark:hover:bg-blue-400"
                  href="#atlas"
                >
                  Explore the atlas
                </Link>
                <Link
                  className="inline-flex items-center rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-200 dark:border-slate-700 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:text-white"
                  href="/docs/api"
                >
                  Browse the API
                </Link>
              </div>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3 text-xs font-medium uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/70 px-4 py-2 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/60">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live refresh ready
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/70 px-4 py-2 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/60">
                  {heroGroupSubtitle}
                </div>
              </div>
              <dl className="mt-12 grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-white/70 bg-white/80 px-5 py-6 text-left shadow-lg backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
                  <dt className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Groups tracked
                  </dt>
                  <dd className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
                    {GROUPS.length}
                  </dd>
                </div>
                <div className="rounded-2xl border border-white/70 bg-white/80 px-5 py-6 text-left shadow-lg backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
                  <dt className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Samples indexed
                  </dt>
                  <dd className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
                    {initialData.sampleSize.toLocaleString()}
                  </dd>
                </div>
                <div className="rounded-2xl border border-white/70 bg-white/80 px-5 py-6 text-left shadow-lg backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
                  <dt className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Top haplogroup
                  </dt>
                  <dd className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">
                    {topHaplogroup ? (
                      <>
                        {topHaplogroup.haplogroup}
                        <span className="ml-2 text-sm font-semibold text-blue-600 dark:text-blue-300">
                          {topHaplogroup.percentage}%
                        </span>
                      </>
                    ) : (
                      "Awaiting data"
                    )}
                  </dd>
                </div>
                <div className="rounded-2xl border border-white/70 bg-white/80 px-5 py-6 text-left shadow-lg backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
                  <dt className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Last refresh
                  </dt>
                  <dd className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">
                    {updatedAtLabel}
                    <span className="mt-1 block text-sm font-normal text-slate-500 dark:text-slate-400">
                      {markerCount > 0
                        ? `${markerCount} unique STR markers`
                        : "Run a refresh to unlock insights"}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>
          </section>
          <section id="atlas" className="-mt-24 flex-1 px-6 pb-12 sm:px-10 lg:-mt-32">
            <div className="mx-auto max-w-6xl">
              <div className="rounded-3xl border border-slate-200/70 bg-white/90 p-6 shadow-2xl shadow-slate-200/60 backdrop-blur dark:border-slate-800/80 dark:bg-slate-900/80 dark:shadow-none lg:p-10">
                <Dashboard
                  initialGroup={group}
                  initialData={initialData}
                  initialStats={initialStats}
                />
              </div>
            </div>
          </section>
        </main>
      </div>
      <footer className="border-t border-slate-200 bg-white/80 px-6 py-4 text-sm text-slate-500 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-400">
        Data updated every 8 hours • Sources: FamilyTreeDNA public haplogroup projects
      </footer>
    </div>
  );
};

export default Page;
