import Link from "next/link";
import { db } from "@/lib/supabase/admin";
import JobDeck from "./jobs/JobDeck";
import { loadDeck } from "@/lib/cockpit/deck";
import { unreadDraftCount, draftsAccount } from "@/lib/mail/imapDraft";
import { getMode, MODES } from "@/lib/mode";

export const metadata = { title: "Today" };

/**
 * Today, calm: a greeting, one line of status, then today's best jobs one at a time.
 * Jobs closing within 3 days come first, then best match, then highest pay.
 */
export default async function Today() {
  const sb = db();
  const mode = await getMode();
  const sv = mode === "local";
  const today = new Date().toISOString().slice(0, 10);
  const [{ deck }, plan, pipeline, drafts] = await Promise.all([
    loadDeck(mode),
    mode === "ai" ? sb.from("ps_events").select("title,due_date,detail").eq("kind", "plan").order("due_date") : Promise.resolve({ data: [] as any[] }),
    sb.from("ps_applications").select("status,ps_jobs!inner(mode)").eq("ps_jobs.mode", mode),
    unreadDraftCount().catch(() => null),
  ]);
  const soon = (d: string | null) => !!d && d >= today && (new Date(d).getTime() - Date.now()) / 86_400_000 <= 3;
  const todays = [...deck]
    .sort((a, b) => Number(soon(b.deadline) && (b.match ?? 0) >= 50) - Number(soon(a.deadline) && (a.match ?? 0) >= 50))
    .slice(0, 15);
  const closing = todays.filter((j) => soon(j.deadline) && (j.match ?? 0) >= 50).length;
  const sent = (pipeline.data ?? []).filter((a: any) => ["sent", "interview", "offer"].includes(a.status)).length;
  const interviews = (pipeline.data ?? []).filter((a: any) => a.status === "interview").length;
  const planDay = (plan.data ?? []).find((p: any) => p.due_date === today) ?? (plan.data ?? []).find((p: any) => p.due_date > today) ?? null;
  const date = new Date().toLocaleDateString(sv ? "sv-SE" : "en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Stockholm" });
  const gmail = `https://mail.google.com/mail/u/?authuser=${draftsAccount()}#drafts`;

  const status = sv
    ? [`${todays.length} jobb att titta på idag`, closing ? `${closing} stänger inom 3 dagar` : "", `${sent} skickade`, interviews ? `${interviews} intervjuer` : ""]
    : [`${todays.length} jobs to look at today`, closing ? `${closing} close within 3 days` : "", `${sent} sent`, interviews ? `${interviews} interviews` : ""];

  const header = (
    <header className="space-y-3">
      <p className="text-muted text-sm capitalize">{date}</p>
      <h1 className="display text-4xl md:text-5xl">{sv ? "God morgon, Linnea." : "Good morning, Linnea."}</h1>
      <p className="text-sm text-muted">{status.filter(Boolean).join(" · ")}</p>
      <div className="flex flex-wrap gap-2">
        {drafts ? <a className="chip" href={gmail} target="_blank" rel="noreferrer">✉ {sv ? `${drafts} utkast väntar i Gmail` : `${drafts} drafts waiting in Gmail`}</a> : null}
        {planDay ? <span className="chip bg-white text-ink border-white">{sv ? "Dag" : "Day"} {planDay.detail?.day}/10: {planDay.title.replace(/^Day \d+: /, "")}</span> : null}
      </div>
    </header>
  );

  return (
    <JobDeck
      jobs={todays}
      skills={[]}
      sv={sv}
      saved={false}
      hideSkills
      header={header}
      doneNote={<p className="text-muted mt-2">{sv ? "Det var dagens jobb. " : "That's today's jobs. "}<Link className="underline" href="/app/jobs">{sv ? "Fler finns under Jobb." : "More under Jobs."}</Link> <span className="block text-xs mt-1">{MODES[mode].label}</span></p>}
    />
  );
}
