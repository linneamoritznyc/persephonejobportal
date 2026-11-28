/**
 * JobTech JobAd Enrichments (ported from vetlandajobb lib/jobtech.ts enrichText).
 * Reads an ad's free text and returns taxonomy competencies, traits and the
 * likely occupation. Free, no key. Best effort: null on any problem.
 */
export interface Enriched { occupation: string | null; competencies: string[]; traits: string[] }

export async function enrichAd(headline: string, text: string): Promise<Enriched | null> {
  try {
    const res = await fetch("https://jobad-enrichments-api.jobtechdev.se/enrichtextdocuments", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ documents_input: [{ doc_id: "1", doc_headline: headline, doc_text: text.slice(0, 8000) }], include_terms_info: false, include_sentences: false }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const c = (Array.isArray(data) ? data[0] : data)?.enriched_candidates ?? {};
    const keep = (xs: any[], min: number) => [...new Set((xs ?? []).filter((x) => (x.prediction ?? 0) >= min).map((x) => x.concept_label || x.term).filter(Boolean))] as string[];
    const occ = [...(c.occupations ?? [])].sort((a, b) => (b.prediction ?? 0) - (a.prediction ?? 0))[0];
    return { occupation: occ?.concept_label ?? null, competencies: keep(c.competencies, 0.5), traits: keep(c.traits, 0.5) };
  } catch {
    return null;
  }
}
