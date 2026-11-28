"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { draftJob, saveDraftText, rewriteDraft, setCv, saveToGmail, markSent, updateContact, thumbs, checkSwedish } from "../../actions";

const KINDS = [
  ["cover_letter", "Cover letter", "Personligt brev"],
  ["email", "Email", "Mejl"],
  ["linkedin_note", "LinkedIn", "LinkedIn"],
  ["follow_up", "Follow-up", "Påminnelse"],
] as const;

type Apply = { email: string | null; url: string | null; by: "email" | "form" };

export default function Editor({ jobId, app, drafts, cvs, facts, apply, sv, company, deadline }: { jobId: string; app: any; drafts: any[]; cvs: any[]; facts: { id: string; text: string }[]; apply: Apply; sv: boolean; company: string; deadline: string | null }) {
  const router = useRouter();
  const [kind, setKind] = useState<string>("cover_letter");
  const [texts, setTexts] = useState<Record<string, string>>(Object.fromEntries(drafts.map((d) => [d.kind, d.body])));
  const [instr, setInstr] = useState("");
  const [toast, setToast] = useState<{ msg: string; bad?: string; link?: string } | null>(null);
  const [lt, setLt] = useState<{ message: string; context: string; replacement?: string }[]>([]);
  const [contact, setContact] = useState({ name: app?.contact_name ?? "", li: app?.contact_linkedin ?? "" });
  const [pending, start] = useTransition();
  const L = (en: string, svText: string) => (sv ? svText : en);
  const draft = drafts.find((d) => d.kind === kind);
  const text = texts[kind] ?? "";
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const say = (msg: string, bad?: string, link?: string) => {
    setToast({ msg, bad, link });
    setTimeout(() => setToast(null), 7000);
  };

  if (!app || !drafts.length) {
    return (
      <div className="card p-4 md:p-5">
        <h2 className="display text-2xl">{L("Application", "Ansökan")}</h2>
        <p className="text-sm text-muted mt-1">{L("No draft yet. Persephone writes the cover letter, email and LinkedIn note from your facts.", "Inget brev än. Persephone skriver personligt brev och mejl utifrån din profil.")}</p>
        <input className="field mt-3" placeholder={L("Optional instruction, for example: lead with the voice agent", "Valfri instruktion, till exempel: nämn att jag har körkort")} value={instr} onChange={(e) => setInstr(e.target.value)} />
        <button className="btn btn-primary mt-3" disabled={pending} onClick={() => start(async () => { const r = await draftJob(jobId, instr || undefined); r.ok ? router.refresh() : say(r.error); })}>{pending ? L("Writing...", "Skriver...") : L("Draft it", "Skriv ansökan")}</button>
        {toast ? <p className="text-sm text-amber mt-2">{toast.msg}</p> : null}
      </div>
    );
  }

  return (
    <div className="card p-4 md:p-5 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="display text-2xl mr-auto">{L("Application", "Ansökan")}</h2>
        <button className="chip" onClick={() => start(async () => { await thumbs(jobId, 1); say(L("Noted: more like this.", "Noterat: fler sådana.")); })}>{L("Good match", "Bra match")}</button>
        <button className="chip" onClick={() => start(async () => { await thumbs(jobId, -1); say(L("Noted: fewer like this.", "Noterat: färre sådana.")); })}>{L("Poor match", "Dålig match")}</button>
      </div>

      <label className="block text-sm">
        <span className="text-muted">{L("CV version", "CV")}</span>
        <div className="flex gap-2 mt-1">
          <select className="field" defaultValue={app.cv_version ?? ""} onChange={(e) => start(async () => { await setCv(app.id, e.target.value); router.refresh(); })}>
            {cvs.map((c) => <option key={c.code} value={c.code}>{c.code}: {c.name}</option>)}
          </select>
          <a className="btn btn-ghost" href={`/api/cockpit/cv/${app.cv_version ?? "1S"}`} target="_blank" rel="noreferrer">{L("Preview PDF", "Visa PDF")}</a>
        </div>
      </label>

      <div className="flex gap-1 border-b border-line">
        {KINDS.filter(([k]) => texts[k] != null).map(([k, en, svLabel]) => (
          <button key={k} onClick={() => setKind(k)} className={`px-3 py-2 text-sm -mb-px border-b-2 transition-all duration-200 ${kind === k ? "border-pom text-ink" : "border-transparent text-muted"}`}>{sv ? svLabel : en}</button>
        ))}
      </div>

      {draft?.subject ? <p className="text-xs text-muted">Subject: {draft.subject}</p> : null}
      <textarea
        className="field min-h-72 leading-relaxed"
        value={text}
        onChange={(e) => setTexts((t) => ({ ...t, [kind]: e.target.value }))}
        onBlur={() => draft && start(async () => { const r = await saveDraftText(draft.id, text); if (!r.ok) say(r.error, (r as any).sentence); })}
      />
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={`num ${kind === "linkedin_note" && words > 80 ? "text-pom" : "text-muted"}`}>{words} {L("words", "ord")}{kind === "linkedin_note" ? " / 80" : ""}</span>
        <button className="btn btn-ghost" onClick={() => navigator.clipboard.writeText(text).then(() => say(L("Copied.", "Kopierat.")))}>{L("Copy", "Kopiera")}</button>
        {(["shorter", "confident", "swedish", "english"] as const).map((m) => (
          <button key={m} className="btn btn-ghost" disabled={pending || !draft} onClick={() => start(async () => { const r = await rewriteDraft(draft.id, m); r.ok ? setTexts((t) => ({ ...t, [kind]: r.body })) : say(r.error); })}>
            {(sv ? { shorter: "Kortare", confident: "Säkrare ton", swedish: "Svenska", english: "Engelska" } : { shorter: "Shorter", confident: "More confident", swedish: "Swedish", english: "English" })[m]}
          </button>
        ))}
        <button className="btn btn-ghost" disabled={pending} onClick={() => start(async () => { const r = await checkSwedish(text); r.ok ? (setLt(r.matches), say(r.matches.length ? `${r.matches.length} language notes` : "No language issues found.")) : say(r.error); })}>Check Swedish</button>
      </div>
      {lt.length ? (
        <ul className="text-xs space-y-1">
          {lt.map((m, i) => (
            <li key={i} className="raised rounded-lg p-2">
              <span className="text-amber">{m.message}</span> <span className="text-muted">“{m.context}”</span>
              {m.replacement ? <button className="chip ml-2" onClick={() => setTexts((t) => ({ ...t, [kind]: t[kind].replace(m.context, m.context.replace(/\S+/, m.replacement!)) }))}>Use “{m.replacement}”</button> : null}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex gap-2">
        <input className="field" placeholder={L("Instruction for a rewrite", "Instruktion för att skriva om")} value={instr} onChange={(e) => setInstr(e.target.value)} />
        <button className="btn btn-ghost" disabled={pending} onClick={() => start(async () => { const r = await draftJob(jobId, instr || undefined); r.ok ? router.refresh() : say(r.error); })}>{L("Regenerate", "Skriv om")}</button>
      </div>

      {facts.length ? (
        <details className="text-xs text-muted">
          <summary className="cursor-pointer">Cited facts ({facts.length})</summary>
          <ul className="mt-2 space-y-1">{facts.map((f) => <li key={f.id}><b className="text-ultra">{f.id}</b> {f.text}</li>)}</ul>
        </details>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <input className="field" placeholder={L("Contact name", "Kontaktperson")} value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} onBlur={() => updateContact(app.id, contact.name, contact.li)} />
        <input className="field" placeholder={L("Contact LinkedIn URL", "Kontaktpersonens LinkedIn")} value={contact.li} onChange={(e) => setContact((c) => ({ ...c, li: e.target.value }))} onBlur={() => updateContact(app.id, contact.name, contact.li)} />
      </div>

      <ApplyPanel app={app} apply={apply} sv={sv} company={company} deadline={deadline} letter={texts.cover_letter ?? ""} pending={pending}
        onGmail={() => start(async () => {
          const r = await saveToGmail(app.id);
          r.ok ? say(apply.email ? `Draft saved, addressed to ${apply.email}. Open Gmail, read it, press Send.` : "Draft saved. Open Gmail to send.", undefined, "https://mail.google.com/mail/u/?authuser=linneamoritzcv@gmail.com#drafts") : say(r.error, (r as any).sentence);
        })}
        onSent={() => start(async () => { await markSent(app.id); say("Marked sent. A follow-up draft is ready for day 5."); router.refresh(); })}
        onCopy={(t: string) => navigator.clipboard.writeText(t).then(() => say("Copied."))}
      />

      {toast ? (
        <div role="status" className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 card px-4 py-3 text-sm shadow-xl z-30 max-w-md">
          <p>{toast.msg} {toast.link ? <a className="underline text-gold" href={toast.link} target="_blank" rel="noreferrer">Open Gmail</a> : null}</p>
          {toast.bad ? <p className="mt-1 text-pom">“{toast.bad}”</p> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Step by step: how this employer takes applications, and everything needed to apply from here. */
function ApplyPanel({ app, apply, sv, company, deadline, letter, pending, onGmail, onSent, onCopy }: { app: any; apply: Apply; sv: boolean; company: string; deadline: string | null; letter: string; pending: boolean; onGmail: () => void; onSent: () => void; onCopy: (t: string) => void }) {
  const sent = app.status === "sent";
  const t = sv
    ? { h: "Ansök", how: apply.by === "email" ? `${company} tar emot ansökningar via e-post` : `${company} tar emot ansökningar på sin webbplats`, s1: "1. Läs igenom brevet ovan", gmail: "Spara som utkast i Gmail", form: "Öppna ansökan", cv: "Ladda ner CV", lt: "Ladda ner personligt brev", copy: "Kopiera brevet", s3: apply.by === "email" ? "3. Öppna Gmail och tryck Skicka" : "3. Ladda upp CV och brev i formuläret och skicka", done: sent ? "Skickad" : "Jag har skickat den", dl: "Sista ansökningsdag" }
    : { h: "Apply", how: apply.by === "email" ? `${company} takes applications by email` : `${company} takes applications on their site`, s1: "1. Read the letter above once more", gmail: "Save as Gmail draft", form: "Open the application", cv: "Download CV", lt: "Download cover letter", copy: "Copy letter", s3: apply.by === "email" ? "3. Open Gmail and press Send" : "3. Upload the CV and letter in their form and submit", done: sent ? "Sent" : "I sent it", dl: "Deadline" };
  return (
    <div className="rounded-2xl border border-[#c7d2fe] bg-gradient-to-br from-[#eef2ff] via-[#faf5ff] to-[#fdf2f8] p-4 space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h3 className="display text-xl">{t.h}</h3>
        <p className="text-sm text-muted">{t.how}{apply.email ? `: ${apply.email}` : ""}</p>
        {deadline ? <p className="text-xs text-muted ml-auto">{t.dl} {deadline}</p> : null}
      </div>
      <p className="text-sm">{t.s1}</p>
      <div className="flex flex-wrap gap-2">
        <span className="text-sm self-center">2.</span>
        {apply.by === "email" ? (
          <button className="btn btn-primary" disabled={pending} onClick={onGmail}>{pending ? "..." : t.gmail}</button>
        ) : apply.url ? (
          <a className="btn btn-primary" href={apply.url} target="_blank" rel="noreferrer">{t.form}</a>
        ) : null}
        <a className="btn btn-ghost" href={`/api/cockpit/cv/${app.cv_version ?? "1S"}`} target="_blank" rel="noreferrer">{t.cv}</a>
        <a className="btn btn-ghost" href={`/api/cockpit/letter/${app.id}`} target="_blank" rel="noreferrer">{t.lt}</a>
        {apply.by === "form" ? <button className="btn btn-ghost" onClick={() => onCopy(letter)}>{t.copy}</button> : null}
        {apply.by === "form" ? <button className="btn btn-ghost" disabled={pending} onClick={onGmail}>{t.gmail}</button> : null}
      </div>
      <p className="text-sm">{t.s3}</p>
      <button className="btn btn-ghost" disabled={pending || sent} onClick={onSent}>{t.done}</button>
    </div>
  );
}
