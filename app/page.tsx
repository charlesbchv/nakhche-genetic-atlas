import { Suspense } from "react";
import { Header } from "@/components/header";
import { Sidebar } from "@/components/sidebar";
import { Dashboard } from "@/components/dashboard/dashboard";
import { ensureSeedData, getGroupData, getGroupStats } from "@/lib/services/genetics";
import { GROUP_LOOKUP, type GroupSlug } from "@/lib/groups";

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

  return (
    <div className="grid min-h-screen grid-rows-[auto,1fr,auto]">
      <Header />
      <div className="flex">
        <Suspense
          fallback={
            <aside className="hidden w-64 border-r border-slate-200 bg-white/80 p-6 dark:border-slate-800 dark:bg-slate-950/80 max-lg:hidden">
              <div className="h-4 w-32 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-4 space-y-2">
                <div className="h-3 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            </aside>
          }
        >
          <Sidebar />
        </Suspense>
        <main className="flex flex-1 flex-col bg-slate-50/70 p-6 dark:bg-slate-900/50">
          <Dashboard initialGroup={group} initialData={initialData} initialStats={initialStats} />
        </main>
      </div>
      <footer className="border-t border-slate-200 bg-white/80 px-6 py-4 text-sm text-slate-500 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-400">
        Data updated every 8 hours • Sources: FamilyTreeDNA public haplogroup projects
      </footer>
    </div>
  );
};

export default Page;
