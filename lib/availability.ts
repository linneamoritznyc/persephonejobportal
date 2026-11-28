/**
 * Linnea's start date rule: she can start the next working day after she applies.
 * Apply Monday 30 Nov, start Tuesday 1 Dec. Weekends and Swedish public holidays are skipped.
 * She can work any hours (day, evening, night, weekend), part-time or full-time.
 */
const TZ = "Europe/Stockholm";

function easter(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(y, month - 1, day));
}

const key = (d: Date) => d.toISOString().slice(0, 10);

/** Swedish public holidays and the de facto days off (julafton, nyårsafton, midsommarafton). */
export function swedishHolidays(y: number): Set<string> {
  const e = easter(y);
  const plus = (n: number) => key(new Date(e.getTime() + n * 86_400_000));
  // Midsommarafton: the Friday between 19 and 25 June.
  let mids = new Date(Date.UTC(y, 5, 19));
  while (mids.getUTCDay() !== 5) mids = new Date(mids.getTime() + 86_400_000);
  return new Set([
    `${y}-01-01`, `${y}-01-06`, `${y}-05-01`, `${y}-06-06`, `${y}-12-24`, `${y}-12-25`, `${y}-12-26`, `${y}-12-31`,
    plus(-2), plus(1), plus(39), key(mids),
  ]);
}

/** Today's date in Stockholm as a UTC-midnight Date. */
function todayInStockholm(now = new Date()): Date {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function nextWorkday(now = new Date()): Date {
  let d = todayInStockholm(now);
  do {
    d = new Date(d.getTime() + 86_400_000);
  } while (d.getUTCDay() === 0 || d.getUTCDay() === 6 || swedishHolidays(d.getUTCFullYear()).has(key(d)));
  return d;
}

export function startDateText(lang: "sv" | "en", now = new Date()): string {
  return nextWorkday(now).toLocaleDateString(lang === "sv" ? "sv-SE" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export const HOURS_SV = "Jag kan jobba alla tider: dag, kväll, natt och helg, på heltid eller deltid.";
export const HOURS_EN = "I can work any hours, including evenings, nights and weekends, part-time or full-time.";

const SV_MONTHS = "januari|februari|mars|april|maj|juni|juli|augusti|september|oktober|november|december";
const EN_MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December";

/** Moves any start date written in a draft to the next working day from now, so a letter sent later stays true. */
export function refreshStartDate(text: string, now = new Date()): string {
  return text
    .replace(new RegExp(`(börja(?: arbeta| jobba)?(?: redan)?(?: den| från och med| fr\\.o\\.m\\.)? )(\\d{1,2} (?:${SV_MONTHS}) \\d{4})`, "gi"), (_m, a) => a + startDateText("sv", now))
    .replace(new RegExp(`(start(?: work(?:ing)?)?(?: on| from| as early as)? )(\\d{1,2} (?:${EN_MONTHS}) \\d{4})`, "gi"), (_m, a) => a + startDateText("en", now));
}
