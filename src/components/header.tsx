import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export const Header = () => (
  <header className="relative overflow-hidden px-6 py-6 backdrop-blur-xl before:absolute before:inset-0 before:-z-10 before:bg-gradient-to-br before:from-white/90 before:via-blue-50/70 before:to-slate-100/70 after:pointer-events-none after:absolute after:-left-20 after:top-12 after:-z-10 after:h-64 after:w-64 after:rounded-full after:bg-sky-200/50 after:blur-3xl dark:before:from-slate-950/95 dark:before:via-slate-900/80 dark:before:to-slate-950/90 dark:after:bg-sky-500/10">
    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/80 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-blue-700 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/80 dark:text-blue-300">
          Living dataset
          <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.45)] animate-pulse" />
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Nakhchi Genetic Atlas
        </h1>
      </div>
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <Link
          href="/docs/api"
          className="inline-flex items-center rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:text-white"
        >
          Consulter l’API
        </Link>
        <ThemeToggle />
      </div>
    </div>
  </header>
);
