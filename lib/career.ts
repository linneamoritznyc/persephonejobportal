/**
 * Career paths between occupations, ported from vetlandajobb lib/career.ts.
 * Data: Arbetsförmedlingen's substitutability relations between occupations
 * (75 = close, short switch; 50 = some retraining; 25 = larger retraining),
 * compressed in data/career_transitions.json (same file as nordiqflow/Kompetensbryggan).
 */
import transitionsRaw from "@/data/career_transitions.json";

const transitions = transitionsRaw as unknown as Record<string, [string, number, string][]>;
const lower = new Map(Object.keys(transitions).map((k) => [k.toLowerCase(), k]));

export interface CareerPath { occupation: string; overlap: number; occupationId: string }

export function careerPathsFor(occupation: string): CareerPath[] {
  const key = lower.get(occupation.toLowerCase().trim());
  if (!key) return [];
  return transitions[key].map(([name, pct, id]) => ({ occupation: name, overlap: pct, occupationId: id })).sort((a, b) => b.overlap - a.overlap);
}

/** Occupations Linnea already has done in local terms (from her Swedish CV). */
export const LOCAL_BASE = ["Lagerarbetare/Terminalarbetare", "Webbredaktör", "Kundtjänstmedarbetare", "Butikssäljare, fackhandel"];

/** Occupations reachable from her base, best overlap per target. */
export function reachableFromBase(): Map<string, number> {
  const out = new Map<string, number>();
  for (const b of LOCAL_BASE) for (const p of careerPathsFor(b)) out.set(p.occupation.toLowerCase(), Math.max(out.get(p.occupation.toLowerCase()) ?? 0, p.overlap));
  return out;
}

/** Overlap (0, 25, 50, 75, 100) between her local background and a job's occupation label. */
export function backgroundOverlap(occupation: string | null | undefined): number {
  if (!occupation) return 0;
  const o = occupation.toLowerCase().trim();
  if (LOCAL_BASE.some((b) => b.toLowerCase() === o)) return 100;
  return reachableFromBase().get(o) ?? 0;
}
