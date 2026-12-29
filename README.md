# Funded & Hiring

Startups that just raised money, matched with the jobs they have open, plus tech, product and AI jobs at other companies. Free, no login.

Funding data and most jobs cover India today. In 8 more countries the site lists remote AI jobs.

Live at <https://fundedandhiring.pages.dev>

## How it works

- `scripts/site-data.mjs` turns raw funding and job records (`data/`, not in this repo) into the two small files the site uses: `public/data/jobs.json` and `public/data/site.json`.
- Jobs are matched to startups by LinkedIn page, then website. Never by name alone.
- `scripts/startup-jobs.mjs` finds every role at funded startups on LinkedIn. It checks a seventh of them each day.
- `scripts/tech-jobs.mjs` fetches tech and product jobs at other companies in India from Indeed.
- Both are paid and share a limit of $10 a month (`JOBS_BUDGET_USD`). `src/data/jobs-spend.json` records every day.
- `src/lib/roles.js` holds every role and the rules that read a role from a job title.
- `scripts/extras.mjs` prepares the YC and launch directory pages. Founder emails are dropped before anything is saved.
- `scripts/buzz.mjs` fetches Reddit posts once a day. It is a paid download. It stops on 25 January 2027 or at $15, and `src/data/spend.json` records every day.
- `src/pages/share/` draws a share image for every hiring startup, and `src/pages/share.png.js` draws the one for every other page.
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

`npm run site-data` also updates `src/data/pages.json`: every page published so far and the day its content last changed. The sitemap dates come from it, and it keeps a page's address working after a startup's jobs close. After the daily update, `npm run indexnow` tells Bing which pages changed.

Every push to `main` deploys to Cloudflare Pages (build command `npm run build`, output `dist`).

Funding and job data is powered by [Mindcase](https://mindcase.co). Questions: [open an issue](https://github.com/ajitg25/fundedAndHiring/issues).
