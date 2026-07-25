"use client";

import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Card, Text, Title } from "@tremor/react";
import { useLanguage } from "@/components/language-provider";
import { SITE } from "@/lib/site";

export const ApiDocsClient = () => {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="space-y-6">
          <Title>{t("apiDocs.title")}</Title>
          <Text>
            {t("apiDocs.intro")}{" "}
            <code className="rounded bg-zinc-200 px-1 py-0.5 text-xs font-mono tracking-tight text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">
              /api
            </code>
            .
          </Text>

          <Card>
            <Title>GET /api/genetic/:group</Title>
            <Text>{t("apiDocs.samplesDesc")}</Text>
            <pre className="mt-3 overflow-x-auto rounded bg-zinc-900 p-3 text-xs text-zinc-100">
{`curl https://your-domain/api/genetic/chechen`}
            </pre>
          </Card>

          <Card>
            <Title>GET /api/genetic/stats/:group</Title>
            <Text>{t("apiDocs.statsDesc")}</Text>
          </Card>

          <Card>
            <Title>POST /api/genetic/refresh</Title>
            <Text>
              {t("apiDocs.refreshDesc")}
            </Text>
            <pre className="mt-3 overflow-x-auto rounded bg-zinc-900 p-3 text-xs text-zinc-100">
{`curl -X POST https://your-domain/api/genetic/refresh \\
  -H "Authorization: Bearer $CRON_ACCESS_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"group":"ingush"}'`}
            </pre>
          </Card>

          <Card>
            <Title>POST /api/genetic/import</Title>
            <Text>
              {t("apiDocs.importDesc")}
            </Text>
            <pre className="mt-3 overflow-x-auto rounded bg-zinc-900 p-3 text-xs text-zinc-100">
{`curl -X POST https://your-domain/api/genetic/import \\
  -H "Content-Type: application/json" \\
  -d '{"group":"chechen","format":"csv","content":"Kit Number,Haplogroup,..."}'`}
            </pre>
          </Card>

          <Text>
            {t("apiDocs.customQuery")}{" "}
            <Link
              className="ml-1 text-blue-600 underline dark:text-zinc-100"
              href={`mailto:${SITE.contactEmail}`}
            >
              {SITE.contactEmail}
            </Link>
            .
          </Text>
        </div>
      </main>
      <footer className="border-t border-zinc-200 bg-white px-4 py-6 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 sm:px-6">
        <div className="mx-auto max-w-4xl">
          {t("apiDocs.footerSources")}
        </div>
      </footer>
    </div>
  );
};
