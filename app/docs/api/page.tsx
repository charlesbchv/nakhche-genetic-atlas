import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Card, Text, Title } from "@tremor/react";

const ApiDocsPage = () => (
  <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
    <Navbar />
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="space-y-6">
          <Title>API Reference</Title>
          <Text>
            Programmatic access to the Nakh Genetic Atlas data. All responses are JSON. Endpoints
            are prefixed with <code className="rounded bg-zinc-200 px-1 py-0.5 text-xs font-mono tracking-tight text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">
              /api
            </code>
            .
          </Text>

          <Card>
            <Title>GET /api/genetic/:group</Title>
            <Text>Returns the latest samples for a group.</Text>
            <pre className="mt-3 overflow-x-auto rounded bg-zinc-900 p-3 text-xs text-zinc-100">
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
              <code className="rounded bg-zinc-200 px-1 py-0.5 text-xs font-mono tracking-tight text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">
                CRON_ACCESS_TOKEN
              </code>{" "}
              is set. Request body supports optional{" "}
              <code className="rounded bg-zinc-200 px-1 py-0.5 text-xs font-mono tracking-tight text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">
                group
              </code>{" "}
              and{" "}
              <code className="rounded bg-zinc-200 px-1 py-0.5 text-xs font-mono tracking-tight text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">
                dryRun
              </code>{" "}
              keys.
            </Text>
            <pre className="mt-3 overflow-x-auto rounded bg-zinc-900 p-3 text-xs text-zinc-100">
{`curl -X POST https://your-domain/api/genetic/refresh \
  -H "Authorization: Bearer $CRON_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"group":"ingush"}'`}
            </pre>
          </Card>

          <Card>
            <Title>POST /api/genetic/import</Title>
            <Text>
              Ingest an operator-provided dataset — for example a member CSV export from a private
              FamilyTreeDNA project. Send JSON with a{" "}
              <code className="rounded bg-zinc-200 px-1 py-0.5 text-xs font-mono tracking-tight text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">
                group
              </code>{" "}
              and the file{" "}
              <code className="rounded bg-zinc-200 px-1 py-0.5 text-xs font-mono tracking-tight text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">
                content
              </code>{" "}
              (CSV or JSON). A non-empty import replaces that group&apos;s samples. The dashboard
              exposes this via the <strong>Import</strong> button.
            </Text>
            <pre className="mt-3 overflow-x-auto rounded bg-zinc-900 p-3 text-xs text-zinc-100">
{`curl -X POST https://your-domain/api/genetic/import \\
  -H "Content-Type: application/json" \\
  -d '{"group":"chechen","format":"csv","content":"Kit Number,Haplogroup,..."}'`}
            </pre>
          </Card>

          <Text>
            Need raw dumps or integrations? Drop us a note at
            <Link
              className="ml-1 text-blue-600 underline dark:text-zinc-100"
              href="mailto:data@nakh-genetics.org"
            >
              data@nakh-genetics.org
            </Link>
            .
          </Text>
      </div>
    </main>
    <footer className="border-t border-zinc-200 bg-white px-4 py-6 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 sm:px-6">
      <div className="mx-auto max-w-4xl">
        Sources: FamilyTreeDNA public haplogroup projects
      </div>
    </footer>
  </div>
);

export default ApiDocsPage;
