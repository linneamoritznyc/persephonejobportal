import { db } from "@/lib/supabase/admin";
import Mirror from "./Mirror";
import SetPassword from "./SetPassword";
import { getMode } from "@/lib/mode";
import { startDateText } from "@/lib/availability";

export const metadata = { title: "Me" };

export default async function Me() {
  const sb = db();
  const mode = await getMode();
  const sv = mode === "local";
  const [{ data: profile }, { data: exps }, { data: facts }, { data: stories }, { data: cvs }, { data: rules }, { data: gifts }, { data: skills }] = await Promise.all([
    sb.from("ps_profile").select("*").eq("id", 1).single(),
    sb.from("ps_experiences").select("*").order("sort"),
    sb.from("ps_facts").select("id,text,tags,strength,source_file").order("strength", { ascending: false }).order("id"),
    sb.from("ps_stories").select("*").order("title"),
    sb.from("ps_cv_versions").select("*").order("code"),
    sb.from("ps_writing_rules").select("*").order("sort"),
    sb.from("ps_gifts").select("*").order("sort"),
    sb.from("ps_skills").select("name,category,level,learning_target").eq("learning_target", false).order("level", { ascending: false }),
  ]);
  const local = (f: any) => (f.tags ?? []).includes("local");
  const myFacts = (facts ?? []).filter((f: any) => (sv ? local(f) : !local(f)));
  const myCvs = (cvs ?? []).filter((c: any) => (sv ? c.code === "L" : c.code !== "L"));
  const mySkills = (skills ?? []).filter((s: any) => sv || !String(s.category ?? "").startsWith("legacy"));
  const min = profile?.salary_min_sek ?? 45000, max = profile?.salary_max_sek ?? 60000;
  return (
    <div className="space-y-6">
      <header>
        <h1 className="display text-4xl">{sv ? "Jag" : "Me"}</h1>
        <p className="text-muted mt-1">
          {sv
            ? `Linnea Moritz · bor i Vetlanda · svenska och engelska som modersmål · kan börja ${startDateText("sv")} · alla tider, heltid eller deltid`
            : `${profile?.headline} · lives in Vetlanda · can start ${startDateText("en")} · English and Swedish (native) · aiming for ${min.toLocaleString("sv-SE")}–${max.toLocaleString("sv-SE")} kr/month`}
        </p>
      </header>
      <Mirror sv={sv} exps={exps ?? []} facts={myFacts} stories={stories ?? []} cvs={myCvs} rules={rules ?? []} gifts={gifts ?? []} skills={mySkills} />
      <SetPassword />
    </div>
  );
}
