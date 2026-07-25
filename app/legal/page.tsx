import type { Metadata } from "next";
import { Navbar } from "@/components/navbar";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Legal & Privacy — Nakh Genetic Atlas"
};

const LegalPage = () => (
  <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
    <Navbar />
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
        Legal &amp; Privacy
      </h1>
      <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
        Last updated {new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(new Date())}
      </p>

      <section id="privacy" className="mt-12 scroll-mt-20">
        <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">Privacy policy</h2>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          <p>
            The Nakh Genetic Atlas visualizes genetic data drawn from public FamilyTreeDNA projects
            and from datasets explicitly imported by project members. We do not collect personal
            data from visitors, set advertising cookies, or track browsing behavior.
          </p>
          <p>
            Genetic records shown here originate from third-party public projects and remain the
            responsibility of their respective project administrators. If you believe a record should
            be removed, contact us at{" "}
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
        <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">Legal notice</h2>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          <p>
            {SITE.name} is an independent, non-commercial research and educational project. It is not
            affiliated with, endorsed by, or sponsored by FamilyTreeDNA or Gene by Gene, Ltd.
          </p>
          <p>
            The data is provided &ldquo;as is&rdquo;, without warranty of any kind. Haplogroup
            classifications and marker values are aggregated from public sources and may contain
            inaccuracies. This site does not provide medical, genealogical, or legal advice.
          </p>
          <p>
            All trademarks and dataset content belong to their respective owners.
          </p>
        </div>
      </section>
    </main>

    <footer className="border-t border-zinc-200 bg-white px-4 py-6 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 sm:px-6">
      <div className="mx-auto max-w-3xl">
        © {new Date().getFullYear()} {SITE.name}
      </div>
    </footer>
  </div>
);

export default LegalPage;
