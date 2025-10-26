# Nakh Genetic Atlas

A full-stack Next.js 14 platform that scrapes, stores, and visualizes Y-DNA haplogroup data for the Chechen, Ingush, and Tushin peoples. The app ingests FamilyTreeDNA project tables on an eight-hour cadence, persists the structured output in PostgreSQL via Prisma, and surfaces an interactive analytics dashboard powered by Tremor and Tailwind CSS.

## Features

- **Automated scraping** with Cheerio, pagination support, and optional mock-mode for offline development.
- **Scheduled refreshes** every eight hours using `node-cron`, plus an on-demand refresh endpoint.
- **PostgreSQL persistence** through Prisma ORM with seeded group metadata and scrape run auditing.
- **REST API** exposed under `/api/genetic`, including stats aggregation and manual refresh triggers.
- **Interactive dashboard** featuring haplogroup distribution, STR marker trends, sample tables, and light/dark theming.

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment:

   ```bash
   cp .env.example .env
   # Update DATABASE_URL, optional CRON_ACCESS_TOKEN, and set USE_MOCK_DATA=true for mock scraping
   ```

3. Run Prisma migrations and seed metadata:

   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

   The dashboard lives at `http://localhost:3000`.

### Background Jobs

- The cron scheduler (`0 */8 * * *`) boots with the Next.js server. For standalone workers, run:

  ```bash
  npm run cron:run
  ```

### API Overview

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/genetic/:group` | GET | Latest structured samples for a group (`chechen`, `ingush`, `tushin`). |
| `/api/genetic/stats/:group` | GET | Haplogroup percentages for the requested group. |
| `/api/genetic/refresh` | POST | Triggers scraping for all groups or a specific `group` sent in the JSON body. Requires `Authorization: Bearer` token if `CRON_ACCESS_TOKEN` is set. |

## Deployment Notes

- **Vercel**: configure a PostgreSQL connection (Neon/Supabase), add cron via Vercel Cron Jobs hitting the refresh endpoint, and set `USE_MOCK_DATA=false`.
- **Render**: deploy the Next.js service alongside a persistent worker process using `npm run cron:run`.
- Add a secure `CRON_ACCESS_TOKEN` to authorize external refresh triggers.

## Testing With Mock Data

Set `USE_MOCK_DATA=true` to bypass live scraping and populate the UI using the bundled example distributions.

---

Crafted for accuracy and transparency around Nakh genetic lineages. Please respect privacy expectations from original data sources when publishing derivatives.
