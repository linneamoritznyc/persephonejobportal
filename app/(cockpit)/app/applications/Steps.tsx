"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { markSent, moveApplication, followedUp } from "../actions";

export type AppCard = {
  id: string; jobId: string; group: Group; title: string; company: string; place: string; deadline: string | null; url: string | null;
  match: number | null; pay: number | null; payFromAd: boolean; appliedAt: string | null; status: string; followUp: string | null;
};
type Group = "send" | "follow" | "waiting" | "interview" | "offer" | "closed";

const ORDER: Group[] = ["follow", "send", "interview", "offer", "waiting", "closed"];

const T = {
  sv: {
    title: "Ansökningar",
    groups: { send: "Att skicka", follow: "Följ upp", waiting: "Väntar på svar", interview: "Intervju", offer: "Erbjudande", closed: "Avslutade" } as Record<Group, string>,
    hint: { send: "Brevet är skrivet. Läs det, skicka det, tryck sedan Jag har skickat den.", follow: "Det har gått 5 dagar. Skicka en kort påminnelse.", waiting: "Skickad. Tryck när du får svar.", interview: "Du är kallad till intervju. Öva först.", offer: "Du har fått ett erbjudande!", closed: "Avslutad." } as Record<Group, string>,
    open: "Öppna och skicka", sent: "Jag har skickat den", drop: "Ta bort", copy: "Kopiera påminnelsen", copied: "Kopierat.", followed: "Jag har följt upp", gotInterview: "Fick intervju", gotNo: "Fick nej", gotOffer: "Fick erbjudande", practice: "Öva inför intervjun", ad: "Annonsen", of: "av", prev: "Föregående", next: "Nästa", empty: "Inget här just nu.", nothing: "Inga ansökningar ännu. Skriv din första under Jobb.", match: "Match", perMonth: "kr/mån", est: "uppskattad", sentOn: "Skickad", left: "dagar kvar", passed: "Sista ansökningsdagen har passerat",
  },
  en: {
    title: "Applications",
    groups: { send: "To send", follow: "Follow up", waiting: "Waiting for reply", interview: "Interview", offer: "Offer", closed: "Closed" } as Record<Group, string>,
    hint: { send: "The letter is written. Read it, send it, then press I sent it.", follow: "It's been 5 days. Send a short follow-up.", waiting: "Sent. Press when you hear back.", interview: "You have an interview. Practise first.", offer: "You have an offer!", closed: "Closed." } as Record<Group, string>,
    open: "Open and send", sent: "I sent it", drop: "Remove", copy: "Copy the follow-up", copied: "Copied.", followed: "I followed up", gotInterview: "Got an interview", gotNo: "Got a no", gotOffer: "Got an offer", practice: "Practise for the interview", ad: "The ad", of: "of", prev: "Previous", next: "Next", empty: "Nothing here right now.", nothing: "No applications yet. Write your first under Jobs.", match: "Match", perMonth: "kr/month", est: "estimate", sentOn: "Sent", left: "days left", passed: "The deadline has passed",
  },
};

export default function Steps({ cards, sv }: { cards: AppCard[]; sv: boolean }) {
  const t = sv ? T.sv : T.en;
  const [items, setItems] = useState(cards);
  const counts = useMemo(() => Object.fromEntries(ORDER.map((g) => [g, items.filter((c) => c.group === g).length])) as Record<Group, number>, [items]);
  const [group, setGroup] = useState<Group>(ORDER.find((g) => cards.some((c) => c.group === g)) ?? "send");
  const [i, setI] = useState(0);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const list = items.filter((c) => c.group === group);
  const card = list[Math.min(i, Math.max(0, list.length - 1))];

  const move = (to: Group, run: () => Promise<unknown>) => card && start(async () => {
    setItems((xs) => xs.map((x) => (x.id === card.id ? { ...x, group: to } : x)));
    await run();
  });

  const daysLeft = card?.deadline ? Math.ceil((new Date(card.deadline).getTime() - Date.now()) / 86_400_000) : null;

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <h1 className="display text-4xl">{t.title}</h1>
      {!items.length ? <div className="card p-10 text-center"><p>{t.nothing}</p><Link className="btn btn-primary mt-4" href="/app/jobs">→</Link></div> : (
        <>
          <nav className="flex flex-wrap gap-1.5">
            {ORDER.map((g) => (
              <button key={g} onClick={() => { setGroup(g); setI(0); }} className={`px-3 py-1.5 rounded-xl text-sm border transition-all ${group === g ? "bg-[#4f46e5] text-white border-transparent" : "bg-white/70 border-line text-muted"} ${counts[g] ? "" : "opacity-50"}`}>
                {t.groups[g]} <span className="num">{counts[g]}</span>
              </button>
            ))}
          </nav>

          {!card ? <div className="card p-10 text-center text-muted">{t.empty}</div> : (
            <article className="card overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-[#4f46e5] via-[#9333ea] to-[#db2777]" />
              <div className="p-5 md:p-7 space-y-4">
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted num">{Math.min(i, list.length - 1) + 1} {t.of} {list.length}</p>
                    <h2 className="display text-2xl md:text-3xl leading-tight mt-1">{card.title}</h2>
                    <p className="font-semibold text-[#9333ea] mt-1">{card.company}</p>
                    <p className="text-sm text-muted mt-0.5">{[card.place, card.appliedAt ? `${t.sentOn} ${card.appliedAt.slice(0, 10)}` : ""].filter(Boolean).join(" · ")}</p>
                    {daysLeft != null && card.group === "send" ? <span className={`chip mt-2 ${daysLeft <= 3 ? "chip-pom" : ""}`}>{daysLeft < 0 ? t.passed : `${daysLeft} ${t.left}`}</span> : null}
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    {card.match != null ? <p className="text-2xl font-bold num">{card.match} %</p> : null}
                    {card.pay != null ? <p className="text-sm num">{card.pay.toLocaleString("sv-SE")} {t.perMonth}{card.payFromAd ? "" : ` (${t.est})`}</p> : null}
                  </div>
                </div>

                <p className="rounded-2xl bg-[#faf5ff] border border-[#e9d5ff] p-4 text-base">{t.hint[card.group]}</p>

                {card.group === "follow" && card.followUp ? (
                  <pre className="whitespace-pre-wrap text-sm rounded-2xl border border-line p-4 bg-white/70 font-sans">{card.followUp}</pre>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  {card.group === "send" ? <>
                    <Link className="btn btn-primary text-base px-6" href={`/app/jobs/${card.jobId}`}>{t.open}</Link>
                    <button className="btn btn-ghost" disabled={pending} onClick={() => move("waiting", () => markSent(card.id))}>{t.sent}</button>
                    <button className="btn btn-ghost" disabled={pending} onClick={() => move("closed", () => moveApplication(card.id, "withdrawn"))}>{t.drop}</button>
                  </> : null}
                  {card.group === "follow" ? <>
                    {card.followUp ? <button className="btn btn-primary" onClick={() => navigator.clipboard.writeText(card.followUp!).then(() => setNote(t.copied))}>{t.copy}</button> : null}
                    <button className="btn btn-ghost" disabled={pending} onClick={() => move("waiting", () => followedUp(card.id))}>{t.followed}</button>
                  </> : null}
                  {card.group === "follow" || card.group === "waiting" ? <>
                    <button className="btn btn-ghost" disabled={pending} onClick={() => move("interview", () => moveApplication(card.id, "interview"))}>{t.gotInterview}</button>
                    <button className="btn btn-ghost" disabled={pending} onClick={() => move("closed", () => moveApplication(card.id, "rejected"))}>{t.gotNo}</button>
                  </> : null}
                  {card.group === "interview" ? <>
                    <Link className="btn btn-primary text-base px-6" href={`/app/interviews/${card.id}`}>{t.practice}</Link>
                    <button className="btn btn-ghost" disabled={pending} onClick={() => move("offer", () => moveApplication(card.id, "offer"))}>{t.gotOffer}</button>
                    <button className="btn btn-ghost" disabled={pending} onClick={() => move("closed", () => moveApplication(card.id, "rejected"))}>{t.gotNo}</button>
                  </> : null}
                  {card.url ? <a className="btn btn-ghost" href={card.url} target="_blank" rel="noreferrer">{t.ad} ↗</a> : null}
                </div>
                {note ? <p className="text-sm text-muted">{note}</p> : null}

                {list.length > 1 ? (
                  <div className="flex justify-between border-t border-line pt-3">
                    <button className="btn btn-ghost" disabled={i === 0} onClick={() => setI((x) => Math.max(0, x - 1))}>← {t.prev}</button>
                    <button className="btn btn-ghost" disabled={i >= list.length - 1} onClick={() => setI((x) => Math.min(list.length - 1, x + 1))}>{t.next} →</button>
                  </div>
                ) : null}
              </div>
            </article>
          )}
        </>
      )}
    </div>
  );
}
