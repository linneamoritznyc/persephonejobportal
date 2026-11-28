"use client";
import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { skipJob, saveForLater, draftJob } from "../actions";

export type DeckJob = {
  id: string; title: string; company: string; place: string; deadline: string | null; employment: string; url: string | null; ad: string;
  match: number | null; matched: string[]; missing: string[]; why: string;
  payLow: number | null; payHigh: number | null; payMonthly: number | null; payFromAd: boolean; payCurrency: "SEK" | "USD";
  saved: boolean; appStatus: string | null; needsLicence?: boolean;
};

const T = {
  sv: { title: "Jobb", fresh: "Nya", saved: "Sparade", of: "av", skills: "Dina kompetenser", more: "Visa alla", less: "Visa färre", match: "Match", has: (a: number, b: number) => `Du har ${a} av ${b} krav`, noSkills: "Annonsen listar inga krav", pay: "Lön", perMonth: "kr/mån", fromAd: "enligt annonsen", est: "uppskattad, annonsen anger ingen lön", skip: "Hoppa över", save: "Spara", unsave: "Sparad", write: "Skriv ansökan", writing: "Skriver...", open: "Öppna annonsen", undo: "Ångra", left: "dagar kvar", left1: "dag kvar", licence: "Kräver utbildning eller legitimation", today: "sista dag idag", done: "Klart! Du har gått igenom alla jobb.", none: "Inga sparade jobb ännu.", keys: "Tangenter: ← hoppa över · S spara · Enter skriv ansökan", youHave: "Du har", youLack: "Saknas", drafted: "Ansökan skriven" },
  en: { title: "Jobs", fresh: "New", saved: "Saved", of: "of", skills: "Your skills", more: "Show all", less: "Show fewer", match: "Match", has: (a: number, b: number) => `You have ${a} of ${b} requirements`, noSkills: "The ad lists no requirements", pay: "Pay", perMonth: "kr/month", fromAd: "from the ad", est: "estimate, the ad lists no salary", skip: "Skip", save: "Save", unsave: "Saved", write: "Write application", writing: "Writing...", open: "Open the ad", undo: "Undo", left: "days left", left1: "day left", licence: "Needs a degree or licence", today: "closes today", done: "Done! You've been through every job.", none: "No saved jobs yet.", keys: "Keys: ← skip · S save · Enter write application", youHave: "You have", youLack: "Missing", drafted: "Application written" },
};

function money(n: number, cur: "SEK" | "USD") {
  if (cur === "USD") return `$${n.toLocaleString("en-US")}`;
  return n.toLocaleString("sv-SE");
}

export default function JobDeck({ jobs, skills, sv, saved, header, hideSkills = false, doneNote }: { jobs: DeckJob[]; skills: string[]; sv: boolean; saved: boolean; header?: ReactNode; hideSkills?: boolean; doneNote?: ReactNode }) {
  const t = sv ? T.sv : T.en;
  const router = useRouter();
  const [i, setI] = useState(0);
  const [gone, setGone] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set(jobs.filter((j) => j.saved).map((j) => j.id)));
  const [allSkills, setAllSkills] = useState(false);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const list = useMemo(() => jobs.filter((j) => !gone.includes(j.id)), [jobs, gone]);
  const job = list[Math.min(i, list.length - 1)];
  const lowerMatched = new Set((job?.matched ?? []).map((s) => s.toLowerCase()));

  const next = (id: string) => { setGone((g) => [...g, id]); };
  const skip = () => job && start(async () => { next(job.id); await skipJob(job.id); });
  const save = () => job && start(async () => {
    const on = !savedIds.has(job.id);
    setSavedIds((s) => { const n = new Set(s); on ? n.add(job.id) : n.delete(job.id); return n; });
    if (!saved && on) next(job.id);
    await saveForLater(job.id, on);
  });
  const write = () => job && start(async () => {
    setMsg(t.writing);
    const r = await draftJob(job.id);
    if (r.ok) router.push(`/app/jobs/${job.id}`); else setMsg(r.error);
  });
  const undo = () => { setGone((g) => g.slice(0, -1)); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea")) return;
      if (e.key === "ArrowLeft") skip();
      else if (e.key.toLowerCase() === "s") save();
      else if (e.key === "Enter") write();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const daysLeft = job?.deadline ? Math.ceil((new Date(job.deadline).getTime() - Date.now()) / 86_400_000) : null;
  const total = job ? job.matched.length + job.missing.length : 0;
  const shownSkills = allSkills ? skills : skills.slice(0, 18);

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {header ?? <header className="flex flex-wrap items-end gap-3">
        <h1 className="display text-4xl mr-auto">{t.title}</h1>
        <nav className="flex gap-1 rounded-2xl bg-white/70 p-1 border border-line">
          <a href="/app/jobs" className={`px-3 py-1.5 rounded-xl text-sm ${!saved ? "bg-[#4f46e5] text-white" : "text-muted"}`}>{t.fresh}</a>
          <a href="/app/jobs?view=saved" className={`px-3 py-1.5 rounded-xl text-sm ${saved ? "bg-[#4f46e5] text-white" : "text-muted"}`}>{t.saved}</a>
        </nav>
      </header>}

      {hideSkills ? null : <section className="card p-4">
        <p className="text-xs uppercase tracking-widest text-muted mb-2">{t.skills}</p>
        <div className="flex flex-wrap gap-1.5">
          {shownSkills.map((s) => <span key={s} className={`chip ${lowerMatched.has(s.toLowerCase()) ? "chip-green" : ""}`}>{s}</span>)}
          {skills.length > 18 ? <button className="chip" onClick={() => setAllSkills((v) => !v)}>{allSkills ? t.less : `${t.more} (${skills.length})`}</button> : null}
        </div>
      </section>}

      {!job ? (
        <div className="card p-10 text-center">
          <p className="text-lg font-semibold">{saved ? t.none : t.done}</p>
          {doneNote}
          {gone.length ? <button className="btn btn-ghost mt-4" onClick={undo}>{t.undo}</button> : null}
        </div>
      ) : (
        <article className="card overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-[#4f46e5] via-[#9333ea] to-[#db2777]" />
          <div className="p-5 md:p-7 space-y-5">
            <div className="flex items-start gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted num">{Math.min(i, list.length - 1) + 1} {t.of} {list.length}</p>
                <h2 className="display text-2xl md:text-3xl leading-tight mt-1">{job.title}</h2>
                <p className="font-semibold text-[#9333ea] mt-1">{job.company}</p>
                <p className="text-sm text-muted mt-0.5">{[job.place, job.employment].filter(Boolean).join(" · ")}</p>
                {daysLeft != null ? <span className={`chip mt-2 ${daysLeft <= 3 ? "chip-pom" : ""}`}>{daysLeft <= 0 ? t.today : `${daysLeft} ${daysLeft === 1 ? t.left1 : t.left}`}</span> : null}
                {job.needsLicence ? <span className="chip chip-amber mt-2 ml-1">{t.licence}</span> : null}
                {job.appStatus ? <span className="chip chip-green mt-2 ml-1">{t.drafted}</span> : null}
              </div>
              <div className="text-center shrink-0">
                <div className={`grid place-items-center w-20 h-20 rounded-full border-4 ${job.match == null ? "border-line" : job.match >= 75 ? "border-[#16a34a]" : job.match >= 50 ? "border-[#d97706]" : "border-[#db2777]"}`}>
                  <span className="text-2xl font-bold num">{job.match ?? "–"}{job.match != null ? <span className="text-sm">%</span> : null}</span>
                </div>
                <p className="text-xs text-muted mt-1">{t.match}</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl bg-[#f0fdf4] border border-[#bbf7d0] p-4">
                <p className="text-sm font-semibold">{total ? t.has(job.matched.length, total) : t.noSkills}</p>
                {job.matched.length ? <div className="flex flex-wrap gap-1.5 mt-2">{job.matched.map((s) => <span key={s} className="chip chip-green">{s}</span>)}</div> : null}
                {job.missing.length ? <><p className="text-xs text-muted mt-3">{t.youLack}</p><div className="flex flex-wrap gap-1.5 mt-1">{job.missing.map((s) => <span key={s} className="chip chip-amber">{s}</span>)}</div></> : null}
              </div>
              <div className="rounded-2xl bg-[#faf5ff] border border-[#e9d5ff] p-4">
                <p className="text-xs uppercase tracking-widest text-muted">{t.pay}</p>
                {job.payMonthly != null ? (
                  <>
                    <p className="text-3xl font-bold num mt-1">{job.payCurrency === "USD" ? money(job.payMonthly, "USD") : `${money(job.payMonthly, "SEK")} ${t.perMonth}`}</p>
                    <p className="text-xs text-muted mt-1">{job.payFromAd ? t.fromAd : t.est}{job.payLow != null && job.payHigh != null && job.payLow !== job.payHigh ? ` (${money(job.payLow, job.payCurrency)}–${money(job.payHigh, job.payCurrency)})` : ""}</p>
                  </>
                ) : <p className="text-sm text-muted mt-1">–</p>}
              </div>
            </div>

            {job.ad ? <p className="text-sm leading-relaxed whitespace-pre-wrap max-h-60 overflow-auto text-ink/80 border-t border-line pt-4">{job.ad}</p> : null}

            <div className="flex flex-wrap gap-2 pt-1">
              <button className="btn btn-primary text-base px-6" disabled={pending} onClick={write}>{pending && msg === t.writing ? t.writing : t.write}</button>
              <button className={`btn ${savedIds.has(job.id) ? "btn-primary" : "btn-ghost"}`} disabled={pending} onClick={save}>{savedIds.has(job.id) ? `★ ${t.unsave}` : `☆ ${t.save}`}</button>
              <button className="btn btn-ghost" disabled={pending} onClick={skip}>{t.skip} →</button>
              {job.url ? <a className="btn btn-ghost" href={job.url} target="_blank" rel="noreferrer">{t.open} ↗</a> : null}
              {gone.length ? <button className="btn btn-ghost ml-auto" onClick={undo}>{t.undo}</button> : null}
            </div>
            {msg && msg !== t.writing ? <p className="text-sm text-pom">{msg}</p> : null}
            <p className="text-xs text-muted hidden md:block">{t.keys}</p>
          </div>
        </article>
      )}
    </div>
  );
}
