# Deploy

- **Production:** https://persephonejobportal.vercel.app (Vercel project `persephonejobportal`, team `linneamoritznycs-projects`, region arn1)
- **Branch:** `claude/zen-shannon-2ko298`. Pushes build automatically. A production deploy can also be made from the Vercel dashboard or the Vercel MCP `create_deployment` with that ref.
- **Cron:** `vercel.json` runs `/api/cron/daily` at 05:30 UTC (06:30 Stockholm). The Hobby plan allows one cron a day. It is protected by `CRON_SECRET`.
- **Database:** Supabase project `apqrvyeujsetxdjkwupx`. Apply migrations from `supabase/migrations` in order. After adding columns to `ps_jobs`, recreate `ps_v_jobs`, because `select j.*` freezes the column list.
- **Seed:** `npx tsx scripts/seed.ts [step]`. The steps are profile, families, experiencesAndFacts, skills, gifts, stories, rules, companies, graph, targets, plan, legacy, cvs, targetScores and local. `cvs` takes several minutes because it translates the Swedish CVs.

## Environment variables (set in Vercel, never committed)

| Name | What |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY | Supabase client |
| SUPABASE_SERVICE_ROLE_KEY | server-side DB access |
| ANTHROPIC_API_KEY (ANTHROPIC_MODEL, ANTHROPIC_FAST_MODEL optional) | letters and job reading |
| GMAIL_DRAFTS_USER, GMAIL_DRAFTS_APP_PASSWORD | IMAP drafts in linneamoritzcv@gmail.com. Drafts only; no send code exists. |
| CRON_SECRET | protects the daily cron |
| PERSEPHONE_ADMIN_TOKEN | Bearer token for `/api/oracle` |
| COCKPIT_ALLOWED_EMAILS | login allowlist (linneamoritzcv@gmail.com) |
| NEXT_PUBLIC_SITE_URL | public URL |
| LANGUAGETOOL_URL (optional) | Swedish grammar check |
| VERCEL_API_TOKEN, VERCEL_PROJECT_ID, VERCEL_TEAM_ID (optional) | shows the deployment on the Agent page |
| DRY_RUN (optional) | drafts go to Persephone/Test |

## Custom domain later

1. In Vercel, open the project, go to Settings, then Domains, and add for example `linneamoritz.dev`.
2. Point DNS as Vercel shows: an A record to 76.76.21.21, or CNAME `cname.vercel-dns.com`.
3. Add `https://<domain>/**` to the Supabase Auth redirect URLs, and set `NEXT_PUBLIC_SITE_URL`.

## Checks

- **Tests:** `npm test`.
- **Typecheck:** `npx tsc --noEmit -p .`.
- **Build:** `npx next build`.
- **CI** (`.github/workflows/ci.yml`) also fails the build if any email-send capability appears.
