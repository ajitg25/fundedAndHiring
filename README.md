# Funded & Hiring

Indian startups that just raised money, matched with the AI and data jobs they have open. Free, no login.

Live at <https://fundedandhiring.pages.dev>

## How it works

- `scripts/site-data.mjs` turns raw funding and job records (`data/`, not in this repo) into the two small files the site uses: `public/data/jobs.json` and `public/data/site.json`.
- Jobs are matched to startups by LinkedIn page, then website. Never by name alone.
- `scripts/extras.mjs` prepares the YC and launch directory pages. Founder emails are dropped before anything is saved.
- `scripts/buzz.mjs` fetches Reddit posts once a day. It is the only paid download. It stops on 25 January 2027 or at $15, and `src/data/spend.json` records every day.
- `src/pages/share/` draws a share image for every hiring startup.
- Astro builds static pages for every city, role and hiring startup.

## Run it

Needs Node 22.23.4 or newer.

```bash
npm install
npm run dev     # http://localhost:4321
npm test
npm run build   # output in dist/
```

`npm run refresh` downloads the latest data. `npm run buzz` fetches the day's Reddit posts and costs about $0.44. A GitHub Action runs both every morning and needs a `DATA_API_KEY` repository secret. If a download looks wrong, the old data stays.

Every push to `main` deploys to Cloudflare Pages (build command `npm run build`, output `dist`).

Funding and job data is powered by [Mindcase](https://mindcase.co). Questions: [open an issue](https://github.com/ajitg25/fundedAndHiring/issues).
