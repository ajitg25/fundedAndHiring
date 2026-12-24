# Funded & Hiring

Indian startups that just raised money, matched with the AI and data jobs they have open. Free, no login.

Live at <https://fundedandhiring.pages.dev>

## How it works

- `scripts/site-data.mjs` turns raw funding and job records (`data/`, not in this repo) into the two small files the site uses: `public/data/jobs.json` and `public/data/site.json`.
- Jobs are matched to startups by LinkedIn page, then website. Never by name alone.
- Astro builds static pages for every city, role and hiring startup.

## Run it

Needs Node 22.23.4 or newer.

```bash
npm install
npm run dev     # http://localhost:4321
npm test
npm run build   # output in dist/
```

`npm run refresh` downloads the latest data. A GitHub Action runs it every morning and needs a `DATA_API_KEY` repository secret. If a download looks wrong, the old data stays.

Every push to `main` deploys to Cloudflare Pages (build command `npm run build`, output `dist`).

Funding and job data is powered by [Mindcase](https://mindcase.co). Questions: [@unfiltered_ajit](https://x.com/unfiltered_ajit).
