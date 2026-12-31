# Funded & Hiring

Startups that just raised money, matched with the jobs they have open, plus tech, product and AI jobs at other companies. Free, no login.

Funding data and most jobs cover India today. In 8 more countries the site lists remote AI jobs.

Live at <https://fundedandhiring.pages.dev>

## How it works

- `scripts/site-data.mjs` turns raw funding and job records (`data/`, not in this repo) into the two small files the site uses: `public/data/jobs.json` and `public/data/site.json`.
- Jobs are matched to startups by LinkedIn page, then website. Never by name alone.
- `scripts/startup-jobs.mjs` finds every role at funded startups on LinkedIn. It checks all of them every day.
- `scripts/tech-jobs.mjs` fetches tech and product jobs at other companies in India from Indeed.
- `src/lib/roles.js` holds every role and the rules that read a role from a job title.
- `scripts/extras.mjs` prepares the YC and launch directory pages. Founder emails are dropped before anything is saved.
- `scripts/buzz.mjs` fetches Reddit posts once a day.
- `scripts/global.mjs` fetches remote AI jobs in other countries once a day.
- Startup jobs, tech jobs, Reddit posts and jobs in other countries are paid, and share $20 of credits (`CREDITS` in `scripts/budget.mjs`). They stop when it is used up. The `*spend.json` files in `src/data` record every day, and `scripts/credits.mjs` opens a GitHub issue at 75%.
- Job emails: `functions/api/subscribe.js` saves an address and sends a link, `functions/api/confirm.js` adds the person to the mailing list in Resend, and `scripts/mail.mjs` sends up to 5 new jobs after the daily update. Resend has one list per choice of roles, and a list with no matching new jobs gets no email. They need `RESEND_API_KEY` in Cloudflare and in the GitHub repository secrets. Without it nothing is sent.
- `src/lib/fresh.js` decides what gets a Latest tag: jobs and Reddit threads we first downloaded in the last 2 days.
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
