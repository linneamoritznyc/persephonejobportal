import { db } from "@/lib/supabase/admin";
import Graph from "./Graph";
import { getMode } from "@/lib/mode";
import { LOCAL_BASE, careerPathsFor } from "@/lib/career";
import { localSalaryFor } from "@/lib/salaryLocal";

export const metadata = { title: "Discover" };

export default async function Discover() {
  if ((await getMode()) === "local") return <LocalDiscover />;
  const sb = db();
  const [{ data: occ }, { data: edges }, { data: jobs }, { data: gifts }] = await Promise.all([
    sb.from("ps_occupations").select("id,name,alt_titles,pagerank,overlap,gap_skills,gift_id,is_seed,source"),
    sb.from("ps_occupation_edges").select("source_id,target_id,score"),
    sb.from("ps_v_jobs").select("id,title,company_name,found_by_term").like("found_by_term", "discovery:%").eq("is_open", true).limit(300),
    sb.from("ps_gifts").select("id,professional_language"),
  ]);
  const near = (occ ?? []).filter((o: any) => o.source === "persephone_curated" || (o.pagerank ?? 0) > 0.002);
  const ids = new Set(near.map((o: any) => o.id));
  return (
    <div className="space-y-4">
      <header>
        <h1 className="display text-4xl">Discover</h1>
        <p className="text-muted text-sm mt-1">Kompetensgrafen: occupations your experience opens up, ranked with Personalized PageRank from your 8 seed occupations. Size is PageRank, colour is overlap.</p>
      </header>
      <Graph nodes={near} edges={(edges ?? []).filter((e: any) => ids.has(e.source_id) && ids.has(e.target_id))} jobs={jobs ?? []} gifts={Object.fromEntries((gifts ?? []).map((g: any) => [g.id, g.professional_language[0]]))} />
    </div>
  );
}

/** Local mode: occupations her Swedish work history opens up, from Arbetsförmedlingen's transition map (via vetlandajobb). */
async function LocalDiscover() {
  const { data: jobs } = await db().from("ps_v_jobs").select("id,title,company_name,occupation").eq("mode", "local").eq("is_open", true).limit(1000);
  return (
    <div className="space-y-4">
      <header>
        <h1 className="display text-4xl">Vägar till nya jobb</h1>
        <p className="text-muted text-sm mt-1">Yrken som din erfarenhet öppnar, enligt Arbetsförmedlingens karta över närliggande yrken. 75 % betyder kort omställning, 25 % större. Lön är SCB:s riksgenomsnitt, ungefärlig.</p>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        {LOCAL_BASE.map((b) => (
          <section key={b} className="card p-4 md:p-5">
            <p className="text-sm text-muted">Du har jobbat som</p>
            <h2 className="display text-2xl">{b}</h2>
            <ul className="mt-3 space-y-2">
              {careerPathsFor(b).map((p) => {
                const band = localSalaryFor(p.occupation);
                const open = (jobs ?? []).filter((j: any) => (j.occupation ?? "").toLowerCase() === p.occupation.toLowerCase());
                return (
                  <li key={p.occupation} className="text-sm">
                    <span className={`chip ${p.overlap >= 75 ? "chip-green" : ""}`}>{p.overlap} %</span> <b>{p.occupation}</b> <span className="text-muted num">· {band.low.toLocaleString("sv-SE")}–{band.high.toLocaleString("sv-SE")} kr</span>
                    {open.length ? <span> · {open.slice(0, 3).map((j: any) => <a key={j.id} className="underline ml-1" href={`/app/jobs/${j.id}`}>{j.company_name}</a>)}</span> : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
