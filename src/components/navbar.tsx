"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSelector } from "@/components/language-selector";
import { useLanguage } from "@/components/language-provider";

export const Navbar = () => {
  const pathname = usePathname();
  const { t } = useLanguage();

  const links = [
    { href: "/", label: t("navigation.home") },
    { href: "/#atlas", label: t("navigation.atlas") },
    { href: "/docs/api", label: t("navigation.api") },
    { href: "/#contact", label: t("navigation.contact") }
  ];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          <Image
            src="/assets/logo/logo.png"
            alt={t("site.name")}
            width={48}
            height={48}
            priority
            className="h-12 w-12 rounded-full object-contain dark:bg-white/5"
          />
          <span className="text-base font-semibold tracking-tight text-zinc-900 dark:text-white">
            {t("site.name")}
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                "rounded-md px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400",
                isActive(link.href)
                  ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800/80 dark:hover:text-white"
              )}
            >
              {link.label}
            </Link>
          ))}
          <div className="ml-1 flex items-center gap-1.5 sm:ml-2">
            <LanguageSelector />
            <ThemeToggle />
          </div>
        </nav>
      </div>
    </header>
  );
};
