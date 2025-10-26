import { Suspense } from "react";
import Link from "next/link";
import { Header } from "@/components/header";
import { Sidebar } from "@/components/sidebar";
import { Card, Text, Title } from "@tremor/react";

const ApiDocsPage = () => (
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
      <main className="flex flex-1 flex-col bg-slate-50/70 p-8 dark:bg-slate-900/50">
        <div className="max-w-4xl space-y-6">
          <Title>API Reference</Title>
          <Text>
            Programmatic access to the Nakh Genetic Atlas data. All responses are JSON. Endpoints
            are prefixed with <code className="rounded bg-slate-200 px-1 py-0.5 text-xs font-mono tracking-tight text-slate-800 dark:bg-slate-800 dark:text-slate-100">
              /api
            </code>
            .
          </Text>

          <Card>
            <Title>GET /api/genetic/:group</Title>
            <Text>Returns the latest samples for a group.</Text>
            <pre className="mt-3 overflow-x-auto rounded bg-slate-900 p-3 text-xs text-slate-100">
{`curl https://your-domain/api/genetic/chechen`}
            </pre>
          </Card>

          <Card>
            <Title>GET /api/genetic/stats/:group</Title>
            <Text>Returns haplogroup frequencies as percentages.</Text>
          </Card>

          <Card>
            <Title>POST /api/genetic/refresh</Title>
            <Text>
              Triggers a background scrape. Requires a bearer token if{" "}
              <code className="rounded bg-slate-200 px-1 py-0.5 text-xs font-mono tracking-tight text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                CRON_ACCESS_TOKEN
              </code>{" "}
              is set. Request body supports optional{" "}
              <code className="rounded bg-slate-200 px-1 py-0.5 text-xs font-mono tracking-tight text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                group
              </code>{" "}
              and{" "}
              <code className="rounded bg-slate-200 px-1 py-0.5 text-xs font-mono tracking-tight text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                dryRun
              </code>{" "}
              keys.
            </Text>
            <pre className="mt-3 overflow-x-auto rounded bg-slate-900 p-3 text-xs text-slate-100">
{`curl -X POST https://your-domain/api/genetic/refresh \
  -H "Authorization: Bearer $CRON_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"group":"ingush"}'`}
            </pre>
          </Card>

          <Text>
            Need raw dumps or integrations? Drop us a note at
            <Link
              className="ml-1 text-blue-600 underline dark:text-blue-400"
              href="mailto:data@nakh-genetics.org"
            >
              data@nakh-genetics.org
            </Link>
            .
          </Text>
        </div>
      </main>
    </div>
    <footer className="border-t border-slate-200 bg-white/80 px-6 py-4 text-sm text-slate-500 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-400">
      Data updated every 8 hours • Sources: FamilyTreeDNA public haplogroup projects
    </footer>
  </div>
);

export default ApiDocsPage;
