"use client";

import Link from "next/link";
import { GROUPS } from "@/lib/groups";
import { clsx } from "clsx";
import { usePathname, useSearchParams } from "next/navigation";

type SidebarLink = {
  href: string;
  label: string;
};

const staticLinks: SidebarLink[] = [
  { href: "/", label: "Overview" },
  { href: "/docs/api", label: "API Docs" }
];

export const Sidebar = () => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeGroup = searchParams.get("group") ?? "chechen";

  const groupLinks: SidebarLink[] = GROUPS.map((group) => ({
    href: `/?group=${group.slug}`,
    label: `${group.slug[0]?.toUpperCase()}${group.slug.slice(1)} Data`
  }));

  return (
    <aside className="flex h-full w-64 flex-col border-r border-slate-200 bg-white/80 p-6 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80 max-lg:hidden">
      <nav className="space-y-2 text-sm">
        {staticLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={clsx(
              "block rounded-md px-3 py-2 font-medium transition hover:bg-slate-100 dark:hover:bg-slate-800/80",
              pathname === link.href
                ? "bg-slate-900 text-white dark:bg-slate-200 dark:text-slate-900"
                : "text-slate-600 dark:text-slate-300"
            )}
          >
            {link.label}
          </Link>
        ))}
        <div className="pt-4 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          Groups
        </div>
        {groupLinks.map((link) => {
          const slug = link.href.split("group=")[1] ?? "";
          const isActive = pathname === "/" && activeGroup === slug;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                "block rounded-md px-3 py-2 transition hover:bg-slate-100 dark:hover:bg-slate-800/80",
                isActive
                  ? "bg-slate-900 text-white dark:bg-slate-200 dark:text-slate-900"
                  : "text-slate-600 dark:text-slate-300"
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto pt-6 text-xs text-slate-400 dark:text-slate-500">
        Data updated every 8 hours.
      </div>
    </aside>
  );
};
