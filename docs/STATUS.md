# Persephone: where everything is

Status as of 30 November 2026 (night). Read this first, then the files it points to.

## Repo and branch

- Repo: https://github.com/linneamoritznyc/persephonejobportal (private)
- Branch: `claude/zen-shannon-2ko298`. This is the only branch. All code lives here; there is no `main`.
- Live site: https://persephonejobportal.vercel.app (Vercel project `persephonejobportal`, deployed from this branch)
  - `/` public portfolio
  - `/app` private cockpit, magic-link login for linneamoritzcv@gmail.com only
- Database: Supabase project `apqrvyeujsetxdjkwupx` (shared with the old platsbanken-ai tables). All Persephone tables start with `ps_`.

## What it does

A personal job-hunting agent for Linnea Moritz. Once a day (05:30 UTC, `/api/cron/daily`) it:

1. finds jobs
2. scores them against her skills and "gifts"
3. writes the CV choice, cover letter, email and LinkedIn note
4. saves the email as a Gmail draft by IMAP

It never sends mail. Linnea reads and sends everything herself.

### Two modes (switch in the sidebar)

| | Lokalt (left) | Tech & AI (right) |
|---|---|---|
| Jobs | Simple in-person jobs in Vetlanda and nearby towns (Eksjö, Nässjö, Sävsjö, Uppvidinge, Hultsfred): vikarie, hemtjänst, industri | Well-paid in-office AI, Trust & Safety, product, content and video roles in Sweden outside Stockholm, plus Copenhagen and Oslo. US remote rows are still fetched but never drafted |
| Sources | Platsbanken/JobTech, jobb.vetlanda.se (kommun ads), standing timvikarie signup | Platsbanken Stockholm, company career feeds (Ashby, Lever, Greenhouse, SmartRecruiters, Teamtailor), Remotive, We Work Remotely |
| Letters | Swedish, her fixed "Hej! Jag söker tjänsten som…" email, Swedish CV "L" | Swedish format for Swedish companies, US format for US companies |

### Applying inside the app

Open a job (`/app/jobs/[id]`) and press "Draft it". Then edit the texts.

The Apply panel shows how the employer takes applications:

- **By email:** a Gmail draft addressed to them.
- **By form:** "Open the application" plus downloads of the CV and cover letter PDFs.

Press "I sent it" afterwards. The application then moves to Applications and a follow-up draft is ready for day 5.

## Map of the code

| Area | Where |
|---|---|
| Pages | `app/(public)` portfolio, `app/(cockpit)/app/*` cockpit (Today, Jobs, job detail + `Editor.tsx`, Applications, Me, Discover, Agent, Interviews) |
| Server actions | `app/(cockpit)/app/actions.ts` |
| API routes | `app/api/cron/daily`, `app/api/oracle` (admin tool endpoint), `app/api/cockpit/cv/[code]` and `app/api/cockpit/letter/[id]` (PDFs), `app/api/cockpit/run` |
| Daily agent | `lib/agent/`: `run.ts` (orchestrates), `hunt.ts`, `understand.ts` (Haiku reads the ad), `score.ts`, `write.ts` (Sonnet letters, fact checks), `draft.ts` (Gmail drafts, PDFs, how to apply), `brief.ts`, `discover.ts` |
| Job sources | `lib/hunt/`: `platsbanken.ts`, `local.ts` (Vetlanda and nearby towns, kommun site), `us.ts`, `careers/`, `addByUrl.ts` |
| Scoring | `lib/score/` (set overlap, TF-IDF fit with Wilson CI, final rank), `lib/gifts/pagerank.ts`, `lib/career.ts`. Screens show one Match %. |
| Her availability | `lib/availability.ts`: start = next working day after applying, any hours, part-time or full-time |
| Her profile (source of truth) | `lib/seed/profile.ts` (experiences, facts, gifts, stories, target companies, writing rules), `lib/seed/local.ts` (Swedish local CV) |
| CVs and PDFs | `lib/cv.ts` (19 CV variants: 6 role families × Swedish-English/Swedish/US, plus 5T and L), `lib/pdf.ts` |
| Safety rules | `lib/guard.ts` (banned terms, blocked companies, style lint: no em dashes etc.) |
| Mail | `lib/mail/imapDraft.ts`, `mime.ts` (IMAP APPEND to Drafts only, no send code exists) |
| DB schema | `supabase/migrations/0001`–`0008` |
| Seeding | `scripts/seed.ts` |
| Tests | `tests/rules.test.ts` (`npm test`), CI in `.github/workflows/ci.yml` |
| Background and prompts | `docs/prompts/01`–`05` (the build specs, in order), `docs/context/` (extra career context) |

## Hard rules

- **Never send email.** Drafts only.
- **Never write the banned terms or company** in `lib/guard.ts`.
- **Jobs:** no gig platforms. Stockholm track keeps permanent roles, part-time or full-time.
- **Her facts:** lives in Vetlanda; starts the next working day after applying; any hours. Never write "immediately"; write the date.
- **Never mention Crosstrees** anywhere (banned term).
- **Style:** no em dashes.
- **Claims:** never claim Norwegian or Danish. Never call her own projects client work. Never mention lead scoring.

## Recent work (newest first)

- **1 Dec: aim at the best-paid fit.**
  - Solutions Engineer, Sales Engineer, Customer Engineer, Forward Deployed, Pre-sales, Solutions Architect/Consultant, Lösningsarkitekt and Teknisk säljare are searched first on every hunt (`SE_TERMS` in `lib/location.ts`).
  - Burst and the daily run order picks by rank + `payBonus`: Oslo +15, Copenhagen +10, solutions/sales engineering titles +12, listed pay of 60,000+ +5, email-apply +8.
  - Oslo and Copenhagen feeds added (checked 1 Dec, inserted into `ps_companies` and `lib/seed/profile.ts`): Trustpilot (Greenhouse), Pleo and Corti (Ashby), Ardoq, Volue, Trackunit and Element Logic (Teamtailor). Teamtailor RSS now filters by place too. A job listed as "Stockholm or Oslo" counts.
  - Next: a Norwegian/Danish job board source (Platsbanken covers Sweden only).

- **30 Nov, night: Burst mode, 1,000 applications a week.**
  - New location rule (`lib/location.ts`): in-office only, Sweden outside the Stockholm area, plus Copenhagen and Oslo. Platsbanken now searches all of Sweden (100 hits per term) and drops the Stockholm area and remote ads. Career feeds use the same rule.
  - `lib/agent/burst.ts` + `POST /api/cockpit/burst`: one round refills the pool (hunt at most every 6 h), scores with 8 workers, then writes and saves Gmail drafts 5 at a time, up to 30 per round. Max 2 applications per company. Email-apply jobs first. Jobs that fail twice are skipped. Each round also syncs what she already sent.
  - Agent page: a Burst panel with a target (default 150), live progress, cost, and counters for sent today, waiting in Gmail and written today.
  - Daily run drafts 15 (was 5) with the same picker and rules.
  - Portfolio and prompts no longer say Stockholm.

- **28 Nov, evening:**
  - Jobs, Today and Applications are calm one-at-a-time screens, like Platsbanken.ai.
  - Match % and monthly pay are shown in plain words.
  - Her availability and location rules are in.
  - The technical-builds facts are added.
  - Swedish screens in Lokalt mode.
  - The CHANGELOG, DEPLOY and GIFTS_ENGINE docs are written.

- **28 Nov:** an Apply step on every job: email or form, CV and letter downloads.
- **24 Nov:** Local mode widened to the towns around Vetlanda, plus the kommun's own job site and a backup Platsbanken source (both ported from the `vetlandajobb` repo). Mode buttons are now Lokalt on the left and Tech & AI on the right. Marketing and contract roles added to the US search.
- **Earlier:**
  - Swedish vs US formats for CVs and letters
  - a fact checker on every letter
  - clickable links in the PDFs
  - the pink Platsbanken-style cockpit
  - the gifts engine

## Ported from vetlandajobb

- `lib/hunt/local.ts`: nearby towns, jobb.vetlanda.se kommun ads, Platsbanken fallback
- `lib/career.ts` + `data/career_transitions.json`: Arbetsförmedlingen career transitions (1,246 occupations). Used for local ranking, the local job page and Discover in Lokalt mode ("Vägar till nya jobb").
- `lib/salaryLocal.ts`: SCB salary bands by occupation for local jobs
- `lib/hunt/enrich.ts`: JobTech JobAd Enrichments, skills for local ads that list none
- Swedish interview practice for local jobs (`practice` in `actions.ts`)
- Not ported, on purpose:
  - Stripe and premium (single user)
  - Neo4j graph (Persephone has its own PageRank graph)
  - CV upload and parsing (her profile is seeded)
  - the chatbot (the oracle endpoint covers it)

## In progress / next
- A photo for the Swedish CV (waiting for one from Linnea).
- Linneamoritzdeveloper portfolio: Linnea will do this later in another repo. It is not part of this repo.
- More docs: `docs/CHANGELOG.md`, `docs/DEPLOY.md`, `docs/GIFTS_ENGINE.md`.
