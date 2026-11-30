"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Burst: calls /api/cockpit/burst round after round until the target is reached.
 * Every application lands in Gmail Drafts (linneamoritzcv@gmail.com). Linnea sends them.
 */
export default function Burst({ sentToday, draftedToday, waiting }: { sentToday: number; draftedToday: number; waiting: number }) {
  const router = useRouter();
  const [target, setTarget] = useState(150);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(0);
  const [inGmail, setInGmail] = useState(0);
  const [cost, setCost] = useState(0);
  const [msg, setMsg] = useState("");
  const stop = useRef(false);

  const go = async () => {
    stop.current = false;
    setRunning(true);
    setDone(0);
    setInGmail(0);
    setCost(0);
    let total = 0;
    let gmail = 0;
    let usd = 0;
    let empty = 0;
    while (!stop.current && total < target) {
      setMsg(`Round running: ${total} of ${target} written so far...`);
      const r = await fetch("/api/cockpit/burst", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ want: Math.min(30, target - total) }) }).catch(() => null);
      const d = r ? await r.json().catch(() => null) : null;
      if (!r?.ok || !d) {
        setMsg(d?.error ?? "A round failed. Trying again in 10 seconds.");
        await new Promise((res) => setTimeout(res, 10_000));
        empty++;
        if (empty >= 3) break;
        continue;
      }
      total += d.written;
      gmail += d.gmail;
      usd += d.cost_usd;
      setDone(total);
      setInGmail(gmail);
      setCost(usd);
      if (!d.gmailOn) {
        setMsg("Gmail drafts are off. Add GMAIL_DRAFTS_APP_PASSWORD in Vercel, then press Start again.");
        break;
      }
      if (d.written === 0) {
        empty++;
        if (empty >= 2) {
          setMsg(`The pool is empty for now: ${total} written. New jobs arrive with tomorrow's hunt.`);
          break;
        }
      } else empty = 0;
    }
    if (!stop.current && total >= target) setMsg(`Done: ${total} applications are waiting in Gmail Drafts. Go send them.`);
    if (stop.current) setMsg(`Stopped at ${total}.`);
    setRunning(false);
    router.refresh();
  };

  return (
    <section className="card p-4 md:p-6 space-y-4">
      <div>
        <h2 className="display text-3xl">Burst</h2>
        <p className="text-sm text-muted mt-1">Writes many applications in a row: in-office roles in Sweden outside Stockholm, plus Copenhagen and Oslo. Max 2 per company. Email-apply jobs come first, so each one is a single click to send in Gmail.</p>
      </div>
      <div className="grid grid-cols-3 gap-3 text-center num">
        <div className="card p-3"><div className="text-3xl">{sentToday}</div><div className="text-xs text-muted">sent today</div></div>
        <div className="card p-3"><div className="text-3xl">{waiting}</div><div className="text-xs text-muted">waiting in Gmail</div></div>
        <div className="card p-3"><div className="text-3xl">{draftedToday}</div><div className="text-xs text-muted">written today</div></div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm flex items-center gap-2">Target
          <input type="number" className="field w-24 num" min={10} max={300} step={10} value={target} onChange={(e) => setTarget(Number(e.target.value) || 150)} disabled={running} />
        </label>
        {running ? (
          <button className="btn btn-ghost" onClick={() => (stop.current = true)}>Stop after this round</button>
        ) : (
          <button className="btn btn-primary" onClick={go}>Start burst</button>
        )}
        <a className="btn btn-ghost" href="https://mail.google.com/mail/u/?authuser=linneamoritzcv@gmail.com#drafts" target="_blank" rel="noreferrer">Open Gmail Drafts</a>
      </div>
      {running || done ? (
        <div className="space-y-1">
          <div className="h-2 rounded bg-line overflow-hidden"><div className="h-full bg-pom transition-all" style={{ width: `${Math.min(100, (done / target) * 100)}%` }} /></div>
          <p className="text-sm num">{done} written · {inGmail} in Gmail · ${cost.toFixed(2)}</p>
        </div>
      ) : null}
      {msg ? <p className="text-sm">{msg}</p> : null}
      <p className="text-xs text-muted">Keep this tab open while it runs. Each round takes up to 5 minutes and writes up to 30.</p>
    </section>
  );
}
