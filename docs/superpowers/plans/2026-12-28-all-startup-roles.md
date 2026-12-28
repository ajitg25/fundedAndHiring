# Every role at funded startups: build plan

> **For agentic workers:** built natively in one session with superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Show every open role at funded startups, plus tech and product jobs at other companies in India.

**Architecture:** Two new paid scripts save small job lists into `src/data/`. `scripts/site-data.mjs` joins them with the funding data and writes `public/data/more.json`, next to the AI-only `jobs.json`. Pages and the browser filter read both.

**Tech Stack:** Node 22, `node --test`, Astro 7, Mindcase API through `download()` in `scripts/refresh.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-28-all-startup-roles-design.md`

## Global constraints

- At most $10 per calendar month for both scripts (`JOBS_BUDGET_USD`). Write the highest price down before paying.
- Match by LinkedIn page or website, never by name.
- `public/data/jobs.json` stays AI only. "AI jobs in ..." pages stay AI only.
- Never save descriptions or recruiter details.
- No commit or push until Ajit asks. Every push to `main` goes live.

## Review focus

1. The same job in the free list and the LinkedIn list: shown once (Task 5).
2. Old links with `?role=AI product, consulting and sales`: still filter (Task 1).
3. A day the script did not run: the next run asks for the past month, so no gap (Task 3).
4. Links that are not `https:`: never saved (Tasks 3 and 4).
5. A city the free data has never seen: metro is `Other`, the job still shows (Task 5).

---

### Task 1: Roles

**Files:** create `src/lib/roles.js`, `scripts/roles.test.mjs`; modify `src/lib/catalog.js`, `src/lib/jobs.js`

**Produces:** `GROUPS: {name, roles: string[]}[]`, `groupOf(role): string`, `isAI(title): boolean`, `isProduct(title): boolean`, `aiRole(title): string`, `roleOf(title): string` (any role), `techRole(title): string | null` (only the Tech and product group). `search()` accepts a role name or a group name in `q.role`.

- [x] Tests: `roleOf` gives Product management for "AI Product Manager", "Head of Product", "Senior Technical Product Owner"; Sales and business development for "Area Manager -Business Development" and "Senior Account Executive"; Marketing and growth for "Performance Marketing Specialist" and "Growth Associate"; Finance and legal for "Senior Legal Engineer"; Software engineer for "Backend Engineer - Payments"; ML and AI engineer for "Applied AI Systems Engineer"; Other for "Chief of Staff". `techRole('Sales Manager')` is null. "Product Marketing Manager" is Marketing, not Product management. `search` with `role: 'Business'` returns only business roles. The old role name still filters.
- [x] Run `node --test scripts/roles.test.mjs`, see it fail, implement, see it pass.

### Task 2: Monthly budget

**Files:** create `scripts/budget.mjs`, `scripts/budget.test.mjs`

**Produces:** `budget(file: URL, {limit, today}) -> Promise<{spent(): number, ran(source): boolean, pay(source, max, fn: () => Promise<{usd, rows}>) -> Promise<{rows} | null>}>`. `pay` returns null without calling `fn` when the month's total plus `max` would pass the limit. File shape: `{"2026-12-28": {"startups": 0.4, "tech": 0.08}}`.

- [x] Tests: refuses past the limit; last month's spending does not count; a failed `fn` keeps the full `max` on record and rethrows; parallel calls cannot pass the limit together; a limit that is not a number refuses everything.
- [x] Fail, implement, pass.

### Task 3: Funded startup jobs

**Files:** create `scripts/startup-jobs.mjs`, `scripts/startup-jobs.test.mjs`, `src/data/startup-jobs.json` (`{checks: {group: date}, jobs: []}`)

**Consumes:** `budget`, `download`, `apiKey`, `matchJobs`, `linkedinKey`, `domainKey`.
**Produces:** `group(id): 0..6`, `windowFor(last, today): 'week' | 'month'`, `keep(rows, startups): Job[]`, `merge(old, fresh, now): Job[]`. A Job has `jobTitle, companyName, companyUrl, companyWebsite, jobUrl, applyUrl, city, workplaceType, experienceLevel, applicants, postedAt, expiresAt`.

- [x] Tests: `windowFor` is month for never and for 8 days ago, week for 7; `keep` drops a similar name with another LinkedIn page, drops non-https links, and has no `description` or `recruiterName`; `merge` drops expired jobs and jobs older than 30 days, and the newer copy of a job wins.
- [x] Fail, implement, pass. One group a day, oldest first. `--all` runs every group that has never run. A group counts as checked only if at least 80% of its searches worked.
- [x] First fill with `--all`. Read 100 jobs by hand: all under the right startup, at least 90 with a sensible role.

### Task 4: Tech jobs elsewhere

**Files:** create `scripts/tech-jobs.mjs`, `scripts/tech-jobs.test.mjs`, `src/data/tech-jobs.json` (`{updated, jobs: []}`)

**Produces:** `tidyTech(rows): Job[]`, same Job shape plus `pay` and `source: 'Indeed'`.

- [x] First Indeed run, one search, to learn the real field names. Same request ids as the script, so nothing is paid twice.
- [x] Tests: drops titles outside the tech roles, repeats and unsafe links; keeps the old list when the new one is under 60% of it.
- [x] Fail, implement, pass. Run all 8 searches. Read 100 jobs by hand. Over 20 from staffing firms: stop and ask Ajit.

### Task 5: Join the data

**Files:** modify `scripts/site-data.mjs`; create `scripts/more-jobs.mjs`, `scripts/more-jobs.test.mjs`

**Produces:** `moreJobs({free, startupJobs, techJobs, now}) -> Job[]` with `metro` and `roleType`; `public/data/more.json` in the same short shape as `jobs.json`. `cheques[].jobs` includes every role. AI product managers in `jobs.json` get `r: 'Product management'`.

- [x] Tests: a job URL already in the free list is left out; Gurgaon becomes Delhi NCR; an unknown city becomes Other; Indeed jobs are never tied to a startup.
- [x] Fail, implement, pass, then rebuild the data files.

### Task 6: Pages and wording

**Files:** modify `src/lib/data.js`, `src/scripts/finder.js`, `src/components/{Finder,Deck,Cheque}.astro`, `src/pages/{index,about,llms.txt.js,sitemap.xml.js}`, `src/pages/jobs/*`, `src/pages/startups/*`, `src/pages/share/[id].png.js`, `README.md`, `.github/workflows/refresh.yml`

- [x] Role filter in three groups, each with an "all" choice. City pages start on "AI and data".
- [x] Role pages for the new roles read both job lists. City, city plus AI role, and company pages read `jobs.json` only.
- [x] Deck shows the newest 60 startups. "AI job" becomes "job" on cheques, startup pages and share pictures.
- [x] Wording as listed in the spec.
- [x] Workflow runs both scripts after `npm run refresh`, then rebuilds the data files, and saves `jobs-spend.json` on failure.

### Task 7: Prove it

- [x] `npm test`, `npm run build`. `npm run check` was not run: its package is not installed in this project. Note build time and file count.
- [x] Open home, jobs, a role page, a city page and a startup page at phone and desktop width. Try the filters.
- [x] Show Ajit, then ask before committing or pushing.
