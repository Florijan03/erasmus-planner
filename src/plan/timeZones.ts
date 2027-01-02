// The time zone of an Erasmus Stay, from its country: the one most of the
// country keeps (mainland Spain, not the Canaries; mainland Portugal, not the
// Azores). A country not listed keeps Central European Time, as most of the
// Erasmus countries do.
const ZONES: Record<string, string> = {
  pt: "Europe/Lisbon",
  es: "Europe/Madrid",
  gb: "Europe/London",
  ie: "Europe/Dublin",
  is: "Atlantic/Reykjavik",
  fr: "Europe/Paris",
  be: "Europe/Brussels",
  nl: "Europe/Amsterdam",
  lu: "Europe/Luxembourg",
  de: "Europe/Berlin",
  at: "Europe/Vienna",
  ch: "Europe/Zurich",
  it: "Europe/Rome",
  mt: "Europe/Malta",
  si: "Europe/Ljubljana",
  hr: "Europe/Zagreb",
  ba: "Europe/Sarajevo",
  rs: "Europe/Belgrade",
  me: "Europe/Podgorica",
  mk: "Europe/Skopje",
  al: "Europe/Tirane",
  hu: "Europe/Budapest",
  sk: "Europe/Bratislava",
  cz: "Europe/Prague",
  pl: "Europe/Warsaw",
  dk: "Europe/Copenhagen",
  no: "Europe/Oslo",
  se: "Europe/Stockholm",
  fi: "Europe/Helsinki",
  ee: "Europe/Tallinn",
  lv: "Europe/Riga",
  lt: "Europe/Vilnius",
  gr: "Europe/Athens",
  cy: "Asia/Nicosia",
  bg: "Europe/Sofia",
  ro: "Europe/Bucharest",
  tr: "Europe/Istanbul",
};

export const DEFAULT_TIME_ZONE = "Europe/Berlin";

export function timeZoneFor(countryCode: string | null | undefined): string {
  return (countryCode && ZONES[countryCode.toLowerCase()]) || DEFAULT_TIME_ZONE;
}

// Today's date (YYYY-MM-DD) where the stay is.
export function todayIn(timeZone: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
  } catch {
    return new Intl.DateTimeFormat("en-CA", { timeZone: DEFAULT_TIME_ZONE }).format(now);
  }
}
