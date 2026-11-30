import { db } from "@/lib/supabase/admin";
import AgentControls from "./AgentControls";
import Burst from "./Burst";
import { draftsConfigured } from "@/lib/mail/imapDraft";

export const metadata = { title: "Agent" };

async function deployment() {
  const token = process.env.VERCEL_API_TOKEN;
  const project = process.env.VERCEL_PROJECT_ID;
  if (!token || !project) return null;
  try {
    const team = process.env.VERCEL_TEAM_ID ? `&teamId=${process.env.VERCEL_TEAM_ID}` : "";
    const r = await fetch(`https://api.vercel.com/v6/deployments?projectId=${project}&limit=1&target=production${team}`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store" });
    const d = await r.json();
    return d.deployments?.[0] ?? null;
  } catch {
    return null;
  }
}

export default async function Agent() {
  const sb = db();
  const midnight = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Stockholm" }) + "T00:00:00+01:00").toISOString();
  const [{ count: sentToday }, { count: draftedToday }, { count: waiting }] = await Promise.all([
    sb.from("ps_applications").select("id", { count: "exact", head: true }).eq("status", "sent").gte("applied_at", midnight),
    sb.from("ps_applications").select("id", { count: "exact", head: true }).gte("stage_changed_at", midnight).in("status", ["drafted", "sent"]),
    sb.from("ps_applications").select("id", { count: "exact", head: true }).eq("status", "drafted"),
  ]);
  const [{ data: runs }, { data: sources }, { data: families }, { data: settings }, { data: brief }, dep] = await Promise.all([
    sb.from("ps_agent_runs").select("*").order("started_at", { ascending: false }).limit(30),
    sb.from("ps_sources").select("*").order("id"),
    sb.from("ps_role_families").select("*").order("id"),
    sb.from("ps_settings").select("*"),
    sb.from("ps_drafts").select("subject,body,created_at").eq("kind", "morning_brief").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    deployment(),
  ]);
  const paused = settings?.find((s: any) => s.key === "cron_paused")?.value === true;
  const last = runs?.[0];
  const when = (d: string) => new Date(d).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "medium", timeStyle: "short" });
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <header>
        <h1 className="display text-4xl">Agent</h1>
        <p className="text-muted text-sm mt-1">Every morning at 06:30 it finds new jobs, matches them to you and writes the best 15 applications. Burst writes as many more as you want. Everything lands in Gmail Drafts, and you press send.</p>
      </header>
      <section className="card p-4 md:p-5">
        {last ? (
          <p className="text-base">
            Last run {when(last.started_at)}: <b>{last.jobs_found}</b> jobs looked at, <b>{last.jobs_new}</b> new, <b>{last.drafts_created}</b> applications written{last.gmail_drafts ? `, ${last.gmail_drafts} saved in Gmail` : ""}.
            {(last.errors ?? []).length ? <span className="text-pom"> {(last.errors ?? []).length} problems, see the log below.</span> : null}
          </p>
        ) : <p>No runs yet.</p>}
        <p className="text-xs text-muted mt-1">Gmail drafts: {draftsConfigured() ? "on" : "off until the app password is added"}{paused ? " · Paused" : ""}{dep ? ` · Site version ${new Date(dep.created).toLocaleDateString("sv-SE")}` : ""}</p>
      </section>
      <Burst sentToday={sentToday ?? 0} draftedToday={draftedToday ?? 0} waiting={waiting ?? 0} />
      <AgentControls paused={paused} sources={sources ?? []} families={families ?? []} />
      {brief ? (
        <details className="card p-4 md:p-5">
          <summary className="cursor-pointer display text-2xl">{brief.subject}</summary>
          <pre className="whitespace-pre-wrap text-sm mt-2 font-sans">{brief.body}</pre>
        </details>
      ) : null}
      <details className="card p-4 md:p-5 overflow-x-auto">
        <summary className="cursor-pointer display text-2xl">Run log</summary>
        <table className="w-full text-sm mt-3 num">
          <thead className="text-muted text-xs text-left">
            <tr><th className="py-1">Started</th><th>Looked at</th><th>New</th><th>Matched</th><th>Written</th><th>Gmail</th><th>Cost</th><th>Log</th></tr>
          </thead>
          <tbody>
            {(runs ?? []).map((r: any) => (
              <tr key={r.id} className="border-t border-line align-top">
                <td className="py-2 pr-2 whitespace-nowrap">{when(r.started_at)}</td>
                <td>{r.jobs_found}</td><td>{r.jobs_new}</td><td>{r.matches_created}</td><td>{r.drafts_created}</td><td>{r.gmail_drafts}</td>
                <td>${Number(r.cost_usd).toFixed(2)}</td>
                <td className="max-w-xs"><details><summary className="cursor-pointer text-muted">{(r.errors ?? []).length ? `${(r.errors ?? []).length} problems` : "open"}</summary><pre className="whitespace-pre-wrap text-xs mt-1 font-sans">{[...(r.log ?? []), ...(r.errors ?? [])].join("\n")}</pre></details></td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
