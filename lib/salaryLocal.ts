/**
 * Local salary indicator, ported from vetlandajobb lib/salary.ts: SCB structural
 * salary statistics by occupation group, national monthly averages (approx. 2023 to 2024).
 * Always labelled as approximate national statistics, never a promise.
 */
export interface SalaryBand { group: string; low: number; high: number; trendPct: number }

const TABLE: [string[], SalaryBand][] = [
  [["underskötersk", "vårdbiträd", "omvårdnad", "hemtjänst"], { group: "Undersköterskor och vårdbiträden", low: 28000, high: 34000, trendPct: 9 }],
  [["sjukskötersk"], { group: "Sjuksköterskor", low: 36000, high: 44000, trendPct: 8 }],
  [["läkare"], { group: "Läkare", low: 55000, high: 80000, trendPct: 7 }],
  [["elevassistent", "lärarvikarie", "vikarie i skola", "timvikarie"], { group: "Elevassistenter och vikarier i skolan", low: 25000, high: 30000, trendPct: 7 }],
  [["lärare", "förskollärare", "pedagog"], { group: "Lärare och pedagoger", low: 32000, high: 41000, trendPct: 8 }],
  [["svetsare", "cnc", "verkstad", "montör", "industri", "operatör", "produktion"], { group: "Process- och maskinoperatörer", low: 29000, high: 36000, trendPct: 10 }],
  [["lager", "truck", "logistik", "plock", "terminal"], { group: "Lager- och terminalpersonal", low: 27000, high: 33000, trendPct: 9 }],
  [["chaufför", "förare", "transport"], { group: "Fordons- och transportförare", low: 28000, high: 35000, trendPct: 9 }],
  [["snickare", "byggnads", "elektriker", "rörmokare", "vvs", "montage"], { group: "Bygg- och hantverksyrken", low: 30000, high: 38000, trendPct: 10 }],
  [["butik", "kassa", "sälj", "handel"], { group: "Försäljare inom detaljhandel", low: 25000, high: 31000, trendPct: 8 }],
  [["kock", "restaurang", "servitör", "kallskänk"], { group: "Kockar och restaurangpersonal", low: 26000, high: 33000, trendPct: 9 }],
  [["städ", "lokalvård"], { group: "Städare och lokalvårdare", low: 24000, high: 29000, trendPct: 8 }],
  [["ekonom", "redovisning", "controller"], { group: "Ekonomi- och redovisningsyrken", low: 35000, high: 48000, trendPct: 7 }],
  [["ingenjör", "tekniker"], { group: "Ingenjörer och tekniker", low: 38000, high: 52000, trendPct: 8 }],
  [["utvecklare", "systemvetare", "programmerare", " it-"], { group: "IT- och systemyrken", low: 40000, high: 58000, trendPct: 9 }],
  [["administrat", "assistent", "handläggare", "reception"], { group: "Administrativa yrken", low: 29000, high: 37000, trendPct: 7 }],
];
const FALLBACK: SalaryBand = { group: "Samtliga yrken", low: 28000, high: 41000, trendPct: 8 };

export function localSalaryFor(occupation: string | null | undefined, title = ""): SalaryBand {
  const hay = `${occupation ?? ""} ${title}`.toLowerCase();
  for (const [keys, band] of TABLE) if (keys.some((k) => hay.includes(k))) return band;
  return FALLBACK;
}
