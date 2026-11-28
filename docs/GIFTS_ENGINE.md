# Gifts engine and matching

How Persephone decides which jobs to show first and what to say in each letter.

## Ported, and from where
- **vetlandajobb:**
  - set-overlap skill score (`lib/score/vetlanda.ts`, `lib/match.ts`)
  - salary tables (`lib/salary.ts`, `lib/salaryLocal.ts`)
  - dedupe
  - the kommun-site source
  - Arbetsförmedlingen career transitions (`lib/career.ts`)
  - JobTech enrichment (`lib/hunt/enrich.ts`)
- **crosstreeslaborintelligence:**
  - TF-IDF fit score with a Wilson 95 % interval (`lib/score/crosstrees.ts`; internal name only, never shown)
  - the occupation seed graph
- **antiapathyjobportal:**
  - IMAP drafting and the MIME builder (`lib/mail`)
  - the CV-persona idea
  - LanguageTool
- **New:**
  - the 10 strengths ("gifts", `lib/seed/profile.ts`)
  - the Haiku Gift Read of each ad (`lib/agent/understand.ts`)
  - Personalized PageRank over the occupation graph (`lib/gifts/pagerank.ts`)
  - fact picking and the claim checker (`lib/agent/write.ts`)

## Ranking
1. Haiku reads the ad. It returns required, preferred and bonus skills, the job family and which strengths the ad calls for.
2. Both scores are computed. The rank is 0.5 × set overlap + 0.5 × the lower bound of the fit interval, plus:
   - a strength bonus (fit × 15, +5 for rare strengths)
   - +10 for a big company
   - in Lokalt mode: +5 for jobs in Vetlanda, +8 for the job types she asked for (vikarie, hemtjänst, industri, lager), and +2 to +6 for Arbetsförmedlingen overlap with her past work.
3. The screens show one number, the match %. Jobs and Today sort by match, then by monthly pay.

## Writing
- **Facts:** letters may only use facts from the master profile.
  - Haiku picks the 6 best facts.
  - A second Haiku pass flags unsupported sentences. They are rewritten, or removed after 2 tries.
- **Guards:** banned terms, blocked companies, style lint (no em dashes, no contrast framing), and no Norwegian or Danish claims.
- **Start date:** always written as a date, the next working day (`lib/availability.ts`).

## Tests
`npm test`: 13 suites covering:
- guards
- the permanent filter
- Wilson intervals and fit scores
- the no-send rule
- fact checks
