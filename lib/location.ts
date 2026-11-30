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
