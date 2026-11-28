# Persephone: where everything is

Status as of 28 November 2026. Read this first, then the files it points to.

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
| Jobs | Simple in-person jobs in Vetlanda and nearby towns (Eksjö, Nässjö, Sävsjö, Uppvidinge, Hultsfred): vikarie, hemtjänst, industri | High-paying AI, tech and martech roles in Stockholm, plus remote US AI consulting and contract roles |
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
| Scoring | `lib/score/` (vetlandajobb set overlap, crosstrees TF-IDF with Wilson CI, final rank), `lib/gifts/pagerank.ts` |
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
- **Jobs:** no gig platforms. Full-time permanent jobs only on the Stockholm track.
- **Style:** no em dashes.
- **Claims:** never claim Norwegian or Danish. Never call her own projects client work. Never mention lead scoring.

## Recent work (newest first)

- **28 Nov:** an Apply step on every job: email or form, CV and letter downloads.
- **24 Nov:** Local mode widened to the towns around Vetlanda, plus the kommun's own job site and a backup Platsbanken source (both ported from the `vetlandajobb` repo). Mode buttons are now Lokalt on the left and Tech & AI on the right. Marketing and contract roles added to the US search.
- **Earlier:**
  - Swedish vs US formats for CVs and letters
  - a fact checker on every letter
  - clickable links in the PDFs
  - the pink Platsbanken-style cockpit
  - the gifts engine

## In progress / next

- Pull the rest of the smart parts from `linneamoritznyc/vetlandajobb`:
  - career graph and career transitions
  - salary data
  - JobTech skill enrichment for ads with no listed skills
  - interview prep
  - CV parsing
- Linneamoritzdeveloper: a copy and upgrade of linneamoritzdev.vercel.app (not started).
- Add `docs/context/technical-builds.md` to the facts.
- Photo for the Swedish CV.
