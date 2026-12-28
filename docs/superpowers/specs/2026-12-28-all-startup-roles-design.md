# Every role at funded startups, plus tech jobs everywhere

Date: 28 December 2026. Status: approved and built.

## Why

The site matches startups that just raised money with the jobs they have open, but it only knows about AI jobs. A funded startup hires in every team. Today 61 of 3,344 funded startups show a job, and people looking for product management work find very little.

## Goals

- Show every open role we can find at startups funded since 2024: tech, product, sales, marketing, HR, finance, operations and the rest.
- Show tech and product management jobs at all other companies in India.
- Make product management, and each other new role, a filter and a page.
- Stay within a hard monthly spending limit.

## Not goals

- Non-tech jobs at companies that are not funded startups.
- Non-AI jobs outside India. The 8 other countries stay as they are.
- Reading each startup's own careers page.
- Matching Indeed jobs to startups. They carry no LinkedIn page, and we never match on name alone.

## This would be a failure

- A job shown under the wrong startup.
- Spending past the limit, or spending that is not recorded.
- "AI jobs in Pune" and similar pages filling up with sales jobs.
- A list where staffing firm adverts bury real startup jobs.

## What the tests showed

- **LinkedIn, 30 startups funded in 2026, two searches each, $0.043 in total.** The first search found 18 of the 19 matching jobs found by both. 8 of the 30 startups had a matching job. Roles included sales, growth, finance, legal, product and engineering.
- 3 of the 22 different jobs belonged to a company with a similar name. The LinkedIn page check caught them.
- **Careers pages, 150 startups, free.** Only 3 had a job board we could read directly.
- **Indeed in India, first run:** 975 jobs kept. About 1 in 100 was from a recruiting firm.

## Approaches

| | How | Trade-off |
|---|---|---|
| A | Indeed only | About $2.40 a month, but no reliable match to funded startups |
| B | LinkedIn search by role, all of India | Up to about $24 a month, and misses many jobs in big roles |
| **C** | LinkedIn by company for funded startups, Indeed for tech jobs elsewhere | About $6 a month, two sources to maintain |

Picked: **C**. The money goes to funded startups, which is what makes the site different.

## Data

### Funded startups (LinkedIn)

- New script `scripts/startup-jobs.mjs`, run after `npm run refresh`, because it needs `data/startups.json`.
- Covers the 3,130 startups funded since 2024 that have a LinkedIn page. This is the same group the site already calls "funded".
- Searches 10 companies at a time in India, with one broad title: `engineer OR developer OR manager OR lead OR associate OR executive OR analyst OR designer OR specialist OR intern`. At most 50 jobs per search. Log any search that hits 50.
- Startups are split into 7 fixed groups by a stable hash of their id. One group runs each day, so each startup is checked weekly. The date each group last ran is saved. If that is more than 7 days ago, or never, ask for the past month. Otherwise ask for the past week.
- Keep a job only when `matchJobs` ties it to a funded startup by LinkedIn page or website.
- Save the kept jobs in `src/data/startup-jobs.json`, because `data/` is not in the repo. Drop descriptions and recruiter details before saving.
- Remove a job at its expiry date, or 30 days after posting, whichever is first.
- If the free AI data already has the same job URL, keep the free copy.
- Work out the metro from the city names in the free data (it maps Gurgaon to Delhi NCR). Unknown cities become `Other`.

### Tech jobs elsewhere (Indeed)

- New script `scripts/tech-jobs.mjs`, daily, working like `scripts/global.mjs`.
- 8 searches in India, 200 jobs each, past 14 days: software engineer, full stack developer, mobile developer, DevOps engineer, QA engineer, cyber security, product manager, product designer.
- Keep a job only when its title fits one of the new tech roles. One of each title per company.
- Each run replaces the list. If it shrinks by more than 40%, keep the old one.

### Spending

- One new record, `src/data/jobs-spend.json`, shared by both scripts. Limit: $10 per calendar month, set by `JOBS_BUDGET_USD`.
- Write down each search's highest possible price before paying, then replace it with the real charge. Start no search that could pass the limit.
- The failure step in `refresh.yml` must save this file too.
- `global.mjs` and `buzz.mjs` keep their own limits.

| | Expected cost |
|---|---|
| First fill, all startups, past month | about $2.40, once |
| LinkedIn after that | about $3.45 a month |
| Indeed | about $2.40 a month |

The LinkedIn numbers are scaled up from 30 startups, so treat them as rough. The $10 limit is what protects the budget.

## Roles

The 10 AI roles stay. New roles, labelled from the job title:

- **Tech and product:** Software engineer, Frontend and full stack, Mobile, DevOps and cloud, QA and testing, Security, Product management, Design, Hardware and manufacturing (added during the build, funded startups only)
- **Business:** Sales and business development, Marketing and growth, Customer success, Operations, HR and recruiting, Finance and legal, Other

Rules:

- Product management is checked first, so "AI Product Manager" moves there from "AI product, consulting and sales". About 69 current jobs move.
- That old role is shown as "AI consulting and sales", but keeps its page address so existing links work.
- A new job with an AI title gets one of the AI roles.

## Pages

- **Role filter:** three groups, each with an "all" choice: AI and data, Tech and product, Business.
- **New role pages:** made by the existing `/jobs/[slug]` page, with the same rules for hiding thin pages from search engines.
- **City and company pages** titled "AI jobs in ..." stay AI only. City pages start with "All AI and data" selected.
- **Startup pages, cheques and share pictures** list every role, and say "5 jobs open" instead of "5 AI jobs open".
- **The cheque deck** shows the newest 60 startups. It puts all its data inside the page, which would get too heavy with hundreds.
- **Wording:** replace "AI and data jobs" where it is no longer true: home, jobs, startups, how it works, `llms.txt`, page descriptions, README. "How it works" must say that startups are checked weekly through LinkedIn, that tech jobs elsewhere come from Indeed, and that those have no funding match.
- New jobs go in their own file, so `jobs.json` stays AI only and the city and company pages keep working unchanged. No splitting by role: today's two files are about 230 KB compressed.

## Checks before it goes live

1. Tests for role labels, startup matching, expiry, repeats, and the monthly limit, including a failed search.
2. After the first fill, read 100 startup jobs by hand. All must be under the right startup, and at least 90 must have a sensible role.
3. After the first Indeed run ($0.08 at most), read 100 jobs by hand. If more than 20 are from staffing firms, stop and decide what to do before showing them.
4. Full build. Check the build time, the number of files, and the home, jobs, role, city and startup pages on a phone-sized screen.
5. Nothing is pushed to `main` until Ajit has seen it, because every push goes live.

## Left to the builder

- The exact title patterns, and how both scripts share code with `global.mjs`.
- How many searches run at once, within the 15 minute limit of the daily job.
- Final page titles and sentences, in the site's current plain style.
