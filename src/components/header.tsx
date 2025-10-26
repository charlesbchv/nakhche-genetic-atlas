import { ThemeToggle } from "@/components/theme-toggle";

export const Header = () => (
  <header className="flex items-center justify-between border-b border-slate-200 bg-white/80 px-6 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-100">
        Nakh Genetic Atlas
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Explore Y-DNA lineages across the Chechen, Ingush, and Tushin peoples.
      </p>
    </div>
    <ThemeToggle />
  </header>
);
