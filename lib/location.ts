/**
 * Where Linnea wants to work (her rule, 30 Nov 2026): in an office, anywhere in
 * Sweden, plus Copenhagen and Oslo. Stockholm and its suburbs are out.
 */
export const EXCLUDED_AREA =
  /stockholm|solna|sundbyberg|nacka|kista|lidingö|danderyd|huddinge|täby|järfälla|sollentuna|bromma|sigtuna|upplands väsby|södertälje|haninge|tyresö|botkyrka|värmdö/i;

export const TARGET_AREA =
  /sweden|sverige|göteborg|gothenburg|mölndal|malmö|malmo|lund|helsingborg|jönköping|jonkoping|linköping|linkoping|norrköping|norrkoping|uppsala|västerås|vasteras|örebro|orebro|umeå|umea|luleå|lulea|växjö|vaxjo|karlstad|borås|boras|halmstad|kalmar|karlskrona|gävle|gavle|sundsvall|eskilstuna|trollhättan|skövde|eksjö|nässjö|vetlanda|värnamo|copenhagen|københavn|kobenhavn|oslo/i;

/** True for a place she wants: a target area, never the Stockholm area. Empty text counts as unknown and passes. */
export function isWantedPlace(location?: string | null): boolean {
  const s = (location ?? "").trim();
  if (!s) return true;
  if (EXCLUDED_AREA.test(s)) return false;
  return TARGET_AREA.test(s) || !/remote|anywhere|usa|united states|london|berlin/i.test(s);
}

/** For ATS feeds, where the location text must name a target area. */
export const WANTED_PLACE = { test: (s: string) => TARGET_AREA.test(s) && !EXCLUDED_AREA.test(s) };

export const PLACE_LABEL = "Sweden outside Stockholm, Copenhagen, Oslo";

/** Solutions and sales engineering: build the demo, explain it, win the deal. Her best-paid fit (1 Dec 2026). */
export const SE_TITLE = /solutions? (engineer|architect|consultant)|sales engineer|pre-?sales|customer engineer|forward[- ]deployed|deployment strategist|lösningsarkitekt|teknisk säljare/i;

export const SE_TERMS = [
  "Solutions Engineer", "Sales Engineer", "Customer Engineer", "Forward Deployed Engineer",
  "Pre-sales", "Solutions Architect", "Solutions Consultant", "Lösningsarkitekt", "Teknisk säljare",
];

/**
 * Pay bonus added to rank when picking what to draft. Oslo and Copenhagen usually pay more
 * than Sweden for the same tech role, and solutions/sales engineering pays above other fits.
 */
export function payBonus(job: { title?: string | null; location?: string | null; salary_max?: number | null }): number {
  const loc = job.location ?? "";
  let b = 0;
  if (/oslo|norway|norge/i.test(loc)) b += 15;
  else if (/copenhagen|københavn|kobenhavn|denmark|danmark/i.test(loc)) b += 10;
  if (SE_TITLE.test(job.title ?? "")) b += 12;
  if ((job.salary_max ?? 0) >= 60000) b += 5;
  return b;
}
