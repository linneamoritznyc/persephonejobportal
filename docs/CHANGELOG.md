# Changelog

Newest first. Live: https://persephonejobportal.vercel.app. Tests: `npm test` (13 suites, all passing on 28 Nov 2026).

## 28 November 2026
- **Calm, one-at-a-time screens** (like Platsbanken.ai):
  - **Jobs:** one job at a time with Skriv ansökan, Spara, Hoppa över and Ångra. Best match first, then highest pay. Her skills are listed, with the current job's matches in green.
  - **Today:** a greeting, one line of status, then today's 15 best jobs one at a time. Jobs closing within 3 days come first.
  - **Applications:** one application at a time, grouped by next step (to send, follow up, waiting, interview, offer, closed), with one clear action per card. Follow-up texts are real, in Swedish or English.
  - **Me, Agent, Interviews, job page:** less clutter. The run log and advanced settings are folded away.
  - **Lokalt mode:** Swedish labels and navigation.
- **Plain numbers:**
  - "Match 87 %" replaces the internal scoring-method names.
  - Pay is one monthly figure, marked "from the ad" or "estimate".
- **Her rules:**
  - She lives in Vetlanda.
  - She can start the next working day after applying (`lib/availability.ts`; skips weekends and Swedish holidays). The date is refreshed in drafts, PDFs and Gmail drafts when they are opened or saved.
  - She works any hours, part-time or full-time. The Stockholm hunt now keeps part-time permanent roles.
  - Crosstrees is a banned term.
- **Ported from vetlandajobb:**
  - nearby towns and jobb.vetlanda.se kommun ads, plus a Platsbanken fallback
  - Arbetsförmedlingen career transitions
  - SCB local salary bands
  - JobTech skill enrichment
  - Swedish interview practice with suggested answers
- **Apply step on every job:** email (a Gmail draft addressed to the employer) or form (open the form and download the CV and letter PDFs).
- **Technical builds context:** 9 new facts and 2 stories (SFW Content Studio, practitioner directory, Persephone).
- **Login:** password sign-in next to the magic link (by another session).

## 23–24 November 2026
- Two modes: Lokalt (Vetlanda) and Tech & AI (Stockholm and US).
- Swedish and US formats for CVs and letters.
- Fact picking and a claim checker on every letter. Lead scoring removed everywhere.
- Clickable links in the PDFs. Cleaned outgoing drafts.
- The pink Platsbanken-style cockpit and login.

## 20–22 November 2026
- Prompts 02–05: the profile, facts, stories and strengths (gifts engine), 12+ CVs, targets, the daily agent, guards and tests.
- The Trust & Safety track, the public portfolio, the cockpit, auth and PWA.
