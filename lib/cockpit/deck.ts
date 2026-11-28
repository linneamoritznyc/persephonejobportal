import "server-only";
import { db } from "@/lib/supabase/admin";
import type { DeckJob } from "@/app/(cockpit)/app/jobs/JobDeck";
import { LOCAL_CV } from "@/lib/seed/local";
import { NEEDS_LICENCE } from "@/lib/localFit";


/**
 * The job deck shared by Today and Jobs: open jobs for a mode, best match first,
 * then highest monthly pay. Skipped, applied and (unless asked for) saved jobs are left out.
 */
export async function loadDeck(mode: string, saved = false) {
  const sb = db();
  let q = sb.from("ps_v_jobs").select("id,title,company_name,location,municipality,deadline,employment_type,url,status,saved_for_later,is_open,salary_min,salary_max,salary_currency,description,full_description,mode").eq("is_open", true).eq("mode", mode).or(`deadline.is.null,deadline.gte.${new Date().toISOString().slice(0, 10)}`).limit(800);
  if (saved) q = q.eq("saved_for_later", true);
  const [{ data: jobs }, { data: matches }, { data: apps }, { data: fb }, { data: skills }] = await Promise.all([
    q,
    allMatches(sb, mode),
    sb.from("ps_applications").select("job_id,status"),
    sb.from("ps_feedback").select("job_id,kind").in("kind", ["skipped", "applied", "rejected"]),
    sb.from("ps_skills").select("name,category,level,learning_target").eq("learning_target", false).order("level", { ascending: false }),
  ]);
  const hidden = new Set((fb ?? []).map((f: any) => f.job_id));
  const byJob = new Map<string, any[]>();
  for (const m of matches ?? []) byJob.set(m.job_id, [...(byJob.get(m.job_id) ?? []), m]);

  const deck: DeckJob[] = (jobs ?? [])
    .filter((j: any) => j.status !== "closed" && (saved || (!hidden.has(j.id) && !j.saved_for_later)))
    .map((j: any) => {
      const ms = byJob.get(j.id) ?? [];
      const c = ms.find((m) => m.method === "crosstrees_v1");
      const v = ms.find((m) => m.method === "vetlandajobb_v1");
      const best = c ?? v;
      const fromAd = j.salary_min != null || j.salary_max != null;
      const lo = j.salary_min ?? best?.salary_estimate_min ?? null;
      const hi = j.salary_max ?? best?.salary_estimate_max ?? null;
      const usd = j.salary_currency === "USD";
      return {
        id: j.id,
        title: j.title,
        company: j.company_name,
        place: j.municipality || j.location || "",
        deadline: j.deadline,
        employment: j.employment_type ?? "",
        url: j.url,
        ad: (j.full_description ?? j.description ?? "").slice(0, 2500),
        match: best?.score != null ? (mode === "local" && NEEDS_LICENCE.test(j.title) && !/vikari/i.test(j.title) ? Math.min(30, Math.round(Number(best.score))) : Math.round(Number(best.score))) : null,
        needsLicence: mode === "local" && NEEDS_LICENCE.test(j.title) && !/vikari/i.test(j.title),
        matched: [...new Set<string>([...(c?.matched ?? []), ...(v?.matched ?? [])])].slice(0, 10),
        missing: (best?.missing_required ?? []).slice(0, 6),
        why: best?.why ?? "",
        payLow: lo,
        payHigh: hi,
        payMonthly: lo != null || hi != null ? Math.round(((lo ?? hi) + (hi ?? lo)) / 2) : null,
        payFromAd: fromAd,
        payCurrency: (usd ? "USD" : "SEK") as "SEK" | "USD",
        saved: !!j.saved_for_later,
        appStatus: apps?.find((a: any) => a.job_id === j.id)?.status ?? null,
      };
    })
    // Best match first, then highest pay.
    .sort((a, b) => (b.match ?? -1) - (a.match ?? -1) || (b.payMonthly ?? 0) - (a.payMonthly ?? 0));

  const mySkills = mode === "local"
    ? [...new Set([...LOCAL_CV.skills, "Svenska", "Engelska", "Kundservice", "Lagerarbete", "Högt tempo", "Noggrannhet", "Sociala medier", "Fysiskt arbete", "Körkort B"].filter((x) => x !== "Körkort B" || LOCAL_CV.skills.includes(x)))]
    : (skills ?? []).filter((s: any) => !String(s.category ?? "").startsWith("legacy")).map((s: any) => s.name);
  return { deck, skills: mySkills };
}

/** Every match row for this mode, in pages of 1000 (the API's row cap). */
async function allMatches(sb: ReturnType<typeof db>, mode: string) {
  const out: any[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data } = await sb.from("ps_matches").select("job_id,method,score,matched,missing_required,why,salary_estimate_min,salary_estimate_max,ps_jobs!inner(mode)").eq("ps_jobs.mode", mode).range(from, from + 999);
    out.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  return { data: out };
}
