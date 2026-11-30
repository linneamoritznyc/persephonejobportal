/**
 * Burst mode: volume drafting, so Linnea can send hundreds of applications a week.
 * Each call runs inside one Vercel function (up to 300 s). The cockpit calls it in a
 * loop until the day's target is reached. It never sends email: Gmail drafts only.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { db } from "../supabase/admin";
import { CostMeter } from "../claude";
import { loadCtx, type Ctx } from "./context";
import { hunt } from "./hunt";
import { runDiscovery } from "./discover";
import { understandJob } from "./understand";
import { scoreAndStore } from "./score";
import { writeApplication, saveWritten, GuardRejection } from "./write";
import { pushApplicationDraft, howToApply } from "./draft";
import { draftsConfigured } from "../mail/imapDraft";
import { BannedTermError } from "../guard";
import { isWantedPlace, payBonus } from "../location";
import { syncSent } from "./sync";

/** At most this many applications per company, so recruiters see her once or twice, never 15 times. */
export const PER_COMPANY_CAP = 2;

export interface PickOpts { mode: "ai" | "local"; min: number; n: number; skip?: Set<string> }

/**
 * Best open matches with no application yet. AI mode keeps in-office roles in her places,
 * caps each company, and puts email-apply jobs first (one click to send from Gmail).
 */
export async function pickCandidates(sb: SupabaseClient, ctx: Ctx, o: PickOpts) {
  const [{ data: apps }, { data: top }] = await Promise.all([
    sb.from("ps_applications").select("job_id,ps_jobs(company_name)"),
    sb
      .from("ps_matches")
      .select("job_id,rank_score,score,primary_gift,gift_read,family_id,ps_jobs!inner(*)")
      .eq("method", "crosstrees_v1")
      .eq("ps_jobs.is_open", true)
      .eq("ps_jobs.mode", o.mode)
      .is("ps_jobs.blocked_reason", null)
      .neq("ps_jobs.status", "closed")
      .gte("rank_score", o.min)
      .order("rank_score", { ascending: false })
      .limit(Math.max(60, o.n * 4)),
  ]);
  const has = new Set((apps ?? []).map((a: any) => a.job_id));
  const perCompany = new Map<string, number>();
  for (const a of apps ?? []) {
    const pj: any = (a as any).ps_jobs;
    const c = ((Array.isArray(pj) ? pj[0]?.company_name : pj?.company_name) ?? "").toLowerCase();
    if (c) perCompany.set(c, (perCompany.get(c) ?? 0) + 1);
  }
  const blockedIds = new Set(ctx.companies.filter((c: any) => c.blocked).map((c: any) => c.id));
  const manual = (j: any) => j.source === "manual";
  const ok: any[] = (top ?? []).filter((m: any) => {
    const j = m.ps_jobs;
    if (has.has(m.job_id) || o.skip?.has(m.job_id) || blockedIds.has(j.company_id)) return false;
    if (o.mode === "ai" && !manual(j) && (j.remote || j.track === "us" || !isWantedPlace(j.location))) return false;
    return true;
  });
  // Order: rank + pay bonus (Oslo, Copenhagen, solutions/sales engineering) + a nudge for email-apply jobs.
  const value = (m: any) => Number(m.rank_score) + payBonus(m.ps_jobs) + (howToApply(m.ps_jobs).by === "email" ? 8 : 0);
  ok.sort((a: any, b: any) => value(b) - value(a));
  const out: any[] = [];
  for (const m of ok) {
    const c = (m.ps_jobs.company_name ?? "").toLowerCase();
    if ((perCompany.get(c) ?? 0) >= PER_COMPANY_CAP) continue;
    perCompany.set(c, (perCompany.get(c) ?? 0) + 1);
    out.push(m);
    if (out.length >= o.n) break;
  }
  return out;
}

export interface BurstOpts { want?: number; min?: number; budgetMs?: number; dryRun?: boolean }
export interface BurstResult { written: number; gmail: number; scored: number; hunted: boolean; left: number; errors: string[]; cost_usd: number; gmailOn: boolean }

/** One burst call: refill the pool if it runs low, score, then write and save drafts in parallel. */
export async function burst(o: BurstOpts = {}): Promise<BurstResult> {
  const sb = db();
  const started = Date.now();
  const budget = o.budgetMs ?? 270_000;
  const left = () => budget - (Date.now() - started);
  const want = Math.min(o.want ?? 30, 60);
  const min = o.min ?? 45;
  const meter = new CostMeter();
  const errors: string[] = [];
  const ctx = await loadCtx(sb);
  let hunted = false;
  let scored = 0;

  // Pick up what she already sent from Gmail, so the counters stay live.
  if (draftsConfigured()) await syncSent(ctx).catch((e: any) => errors.push(`sync: ${e.message}`));

  // Jobs that failed to draft twice are skipped, so one bad ad never blocks the loop.
  const { data: fails } = await sb.from("ps_events").select("job_id").eq("kind", "burst_error").limit(2000);
  const failCount = new Map<string, number>();
  for (const f of fails ?? []) failCount.set(f.job_id, (failCount.get(f.job_id) ?? 0) + 1);
  const skip = new Set([...failCount].filter(([, n]) => n >= 2).map(([id]) => id));

  // 1. Refill: if the pool of ready matches is small and the last hunt is over 6 hours old, hunt again.
  let pool = await pickCandidates(sb, ctx, { mode: "ai", min, n: want, skip });
  const { data: last } = await sb.from("ps_settings").select("value").eq("key", "burst_last_hunt").maybeSingle();
  const lastHunt = last?.value ? new Date(String(last.value)).getTime() : 0;
  if (pool.length < want && Date.now() - lastHunt > 6 * 3_600_000) {
    try {
      const disc = await runDiscovery(ctx);
      const h = await hunt(ctx, disc.terms, () => {});
      errors.push(...h.errors);
      hunted = true;
      await sb.from("ps_settings").upsert({ key: "burst_last_hunt", value: new Date().toISOString() });
    } catch (e: any) {
      errors.push(`hunt: ${e.message}`);
    }
  }

  // 2. Score unscored jobs until the pool can fill this call (or time runs short).
  if (pool.length < want) {
    const { data: unscored } = await sb.from("ps_jobs").select("*").eq("is_open", true).eq("mode", "ai").is("understood_at", null).is("blocked_reason", null).order("first_seen_at", { ascending: false }).limit(want * 3);
    const queue = (unscored ?? []).filter((j: any) => j.source === "manual" || (!j.remote && j.track !== "us" && isWantedPlace(j.location)));
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        while (queue.length && left() > budget * 0.55) {
          const job = queue.shift()!;
          try {
            const u = await understandJob(ctx, job, meter);
            if (u.permanent_full_time === false) {
              await sb.from("ps_jobs").update({ blocked_reason: "not permanent full-time", understood_at: new Date().toISOString() }).eq("id", job.id);
              continue;
            }
            await scoreAndStore(ctx, job, u);
            await sb.from("ps_jobs").update({ understood_at: new Date().toISOString() }).eq("id", job.id);
            scored++;
          } catch (e: any) {
            errors.push(`understand ${job.title}: ${e.message}`);
          }
        }
      })
    );
    pool = await pickCandidates(sb, ctx, { mode: "ai", min, n: want, skip });
  }

  // 3. Write + Gmail draft, 5 at a time.
  let written = 0;
  let gmail = 0;
  const gmailOn = draftsConfigured();
  const queue = [...pool];
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      while (queue.length && left() > 40_000) {
        const m = queue.shift()!;
        try {
          const w = await writeApplication(ctx, m.ps_jobs, m, meter);
          const appId = await saveWritten(ctx, m.job_id, w);
          written++;
          if (gmailOn) {
            const r = await pushApplicationDraft(sb, appId, { dryRun: o.dryRun });
            if (r.ok) gmail++;
          }
        } catch (e: any) {
          const kind = e instanceof GuardRejection || e instanceof BannedTermError ? "guard" : "draft";
          errors.push(`${kind}: ${m.ps_jobs.title}: ${e.message}`);
          await sb.from("ps_events").insert({ kind: "burst_error", job_id: m.job_id, detail: { error: String(e.message).slice(0, 300) } });
        }
      }
    })
  );

  const remaining = await pickCandidates(sb, ctx, { mode: "ai", min, n: 60, skip });
  await sb.from("ps_agent_runs").insert({
    trigger: "manual", dry_run: !!o.dryRun, matches_created: scored, drafts_created: written, gmail_drafts: gmail,
    finished_at: new Date().toISOString(), status: "done", errors, log: [`Burst: ${written} written, ${gmail} in Gmail, ${scored} scored${hunted ? ", hunted" : ""}`],
    cost_usd: Math.round(meter.usd * 10000) / 10000,
  });
  return { written, gmail, scored, hunted, left: remaining.length, errors: errors.slice(0, 20), cost_usd: meter.usd, gmailOn };
}
