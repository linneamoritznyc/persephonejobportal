import { db } from "@/lib/supabase/admin";
import { getMode } from "@/lib/mode";
import Steps, { type AppCard } from "./Steps";

export const metadata = { title: "Applications" };

/**
 * Applications, calm: one application at a time, grouped by what to do next.
 * Saved jobs without a letter stay under Jobs > Saved.
 */
export default async function Applications() {
  const sb = db();
  const mode = await getMode();
  const { data: apps } = await sb
    .from("ps_applications")
    .select("id,job_id,status,applied_at,follow_up_at,replied_at,stage_changed_at,created_at,cv_version,ps_jobs!inner(id,title,company_name,municipality,location,deadline,url,salary_min,salary_max,blocked_reason,mode)")
    .eq("ps_jobs.mode", mode)
    .is("ps_jobs.blocked_reason", null)
    .neq("status", "shortlisted")
    .neq("status", "found")
    .order("stage_changed_at", { ascending: false });
  const ids = (apps ?? []).map((a: any) => a.job_id);
  const appIds = (apps ?? []).map((a: any) => a.id);
  const [{ data: matches }, { data: follow }] = await Promise.all([
    ids.length ? sb.from("ps_matches").select("job_id,method,score,salary_estimate_min,salary_estimate_max").in("job_id", ids) : Promise.resolve({ data: [] as any[] }),
    appIds.length ? sb.from("ps_drafts").select("application_id,subject,body").eq("kind", "follow_up").in("application_id", appIds) : Promise.resolve({ data: [] as any[] }),
  ]);
  const now = Date.now();
  const cards: AppCard[] = (apps ?? []).map((a: any) => {
    const j = a.ps_jobs;
    const ms = (matches ?? []).filter((m: any) => m.job_id === a.job_id);
    const best = ms.find((m: any) => m.method === "crosstrees_v1") ?? ms[0];
    const lo = j.salary_min ?? best?.salary_estimate_min ?? null;
    const hi = j.salary_max ?? best?.salary_estimate_max ?? null;
    const due = a.status === "sent" && a.follow_up_at && new Date(a.follow_up_at).getTime() <= now;
    const group =
      a.status === "drafted" ? "send" :
      due ? "follow" :
      a.status === "sent" ? "waiting" :
      a.status === "interview" ? "interview" :
      a.status === "offer" ? "offer" : "closed";
    const f = (follow ?? []).find((d: any) => d.application_id === a.id);
    return {
      id: a.id, jobId: a.job_id, group, title: j.title, company: j.company_name, place: j.municipality || j.location || "",
      deadline: j.deadline, url: j.url, match: best?.score != null ? Math.round(Number(best.score)) : null,
      pay: lo != null || hi != null ? Math.round(((lo ?? hi) + (hi ?? lo)) / 2 / 500) * 500 : null, payFromAd: j.salary_min != null || j.salary_max != null,
      appliedAt: a.applied_at, status: a.status, followUp: f ? `${f.subject ? `${f.subject}\n\n` : ""}${f.body}` : null,
    };
  });
  // Within a group: closest deadline first, then best match, then pay.
  cards.sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999") || (b.match ?? 0) - (a.match ?? 0) || (b.pay ?? 0) - (a.pay ?? 0));
  return <Steps cards={cards} sv={mode === "local"} />;
}
