import "server-only";
import { cacheLife } from "next/cache";
import {
  distanceKm,
  kindTranslations,
  placesFromNominatim,
  placeWords,
  spotsFromPhoton,
  withoutCaseEnding,
  type Language,
  type Place,
  type Spot,
} from "@/plan";

// Finding places by name with OpenStreetMap's Nominatim, from the server
// (its usage policy: an identifying User-Agent, at most one request a second;
// this app asks only when a Trip is saved or a place is looked up).
const USER_AGENT = "erasmus-planer/1.0 (+https://erasmus-planner.vercel.app)";

// Places by name in any language (Nominatim knows Beč, Vienna and Wien), named
// in the app's language. When the whole of it finds nothing, as a Trip's name
// ("Doček u Madridu") or a case ending ("Barcelonu") doesn't, its likeliest
// words are tried, without the ending first ("Madrid"), a second apart as
// Nominatim asks; then a search that forgives typing (Photon), all at once,
// what it finds named again by Nominatim in the app's language.
// `quick`: the whole name only, for a screen that waits for it (a Trip's
// screen; its place question then searches thoroughly by itself).
export async function searchPlaces(query: string, lang: Language, { quick = false } = {}): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const found = await nominatimPlaces(q, lang);
  if (found.length || quick) return found;
  const attempts = [...new Set(placeWords(q).flatMap((w) => [...withoutCaseEnding(w), w]))];
  for (const [i, attempt] of attempts.slice(0, 3).entries()) {
    await new Promise((wait) => setTimeout(wait, i === 0 ? 1000 : 1100));
    const byWord = await nominatimPlaces(attempt, lang);
    if (byWord.length) return byWord;
  }
  const guess = (await Promise.all([...attempts, q].slice(0, 6).map(photonTown))).find(Boolean);
  if (!guess) return [];
  await new Promise((wait) => setTimeout(wait, 1100));
  const named = await nominatimPlaces([guess.name, guess.country].filter(Boolean).join(", "), lang);
  return named.length ? named.slice(0, 3) : [guess];
}

async function nominatimPlaces(q: string, lang: Language): Promise<Place[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({
    q,
    format: "jsonv2",
    limit: "6",
    addressdetails: "1",
    featureType: "settlement",
    "accept-language": lang,
  }).toString();
  try {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, cache: "no-store" });
    if (!response.ok) return [];
    return placesFromNominatim(await response.json());
  } catch {
    return [];
  }
}

// The best town or city for a search that forgives typing and case endings.
async function photonTown(q: string): Promise<Place | null> {
  if (q.length < 3) return null;
  const url = new URL("https://photon.komoot.io/api/");
  url.search = new URLSearchParams({ q, limit: "1", layer: "city" }).toString();
  try {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    const [f] = (await response.json()).features ?? [];
    const p = f?.properties;
    if (!p?.name) return null;
    const [lng, lat] = f.geometry.coordinates;
    return { name: p.name, country: p.country ?? null, ...(p.state && p.state !== p.name ? { region: p.state } : {}), lat, lng };
  } catch {
    return null;
  }
}

// The country a point lies in, for a place picked on the map.
export async function countryAt(lat: number, lng: number, lang: Language): Promise<string | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.search = new URLSearchParams({ lat: String(lat), lon: String(lng), format: "jsonv2", zoom: "3", "accept-language": lang }).toString();
  try {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, cache: "no-store" });
    if (!response.ok) return null;
    const data = await response.json();
    return data?.address?.country ?? null;
  } catch {
    return null;
  }
}

// Where the Erasmus Stay's city is: home on the map. As the Admin confirmed
// it when there is one; else looked up by its name, once and kept, but only
// when found (a lookup that failed is tried again next time, not kept).
export async function stayHome(stay: { city: string; place: Place | null }): Promise<Place | null> {
  if (stay.place) return stay.place;
  try {
    return await cityPlaceKept(stay.city);
  } catch {
    return null;
  }
}

async function cityPlaceKept(city: string): Promise<Place> {
  "use cache";
  cacheLife("max");
  const [place] = await searchPlaces(city, "hr", { quick: true });
  if (!place) throw new Error(`No place for ${city}`); // not kept: thrown, not returned
  return place;
}

// The country at a point and its two-letter code, for a stay's city pinned
// by hand on the map.
export async function countryCodeAt(lat: number, lng: number, lang: Language): Promise<{ country: string | null; code: string | null }> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.search = new URLSearchParams({ lat: String(lat), lon: String(lng), format: "jsonv2", zoom: "3", addressdetails: "1", "accept-language": lang }).toString();
  try {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, cache: "no-store" });
    if (!response.ok) return { country: null, code: null };
    const a = (await response.json())?.address ?? {};
    const code = typeof a.country_code === "string" ? a.country_code.toLowerCase() : null;
    return { country: a.country ?? null, code: code && /^[a-z]{2}$/.test(code) ? code : null };
  } catch {
    return { country: null, code: null };
  }
}

// Places near a Trip as the name is typed (Photon is made for that, Nominatim
// isn't allowed to be), the Trip's place as the centre; anything further than
// 40 km is left out. When Photon doesn't answer, Nominatim is asked once,
// inside a box round the place.
export async function searchNear(query: string, near: { lat: number; lng: number }, lang: Language): Promise<Spot[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const photon = new URL("https://photon.komoot.io/api/");
  photon.search = new URLSearchParams({ q, lat: String(near.lat), lon: String(near.lng), limit: "10", location_bias_scale: "0.4" }).toString();
  const spots = await photonSpots(photon, lang);
  if (!spots) return nominatimNear(q, near, lang);
  const close = spots.filter((s) => distanceKm(s, near) <= 40);
  if (close.length) return close.slice(0, 5);
  // Nothing close: a kind of place typed in Croatian ("katedrala") is asked
  // for as the countries round it say it ("catedral", "cattedrale", …).
  const other = await Promise.all(
    kindTranslations(q).map((t) => {
      const url = new URL(photon);
      url.searchParams.set("q", t);
      return photonSpots(url, lang);
    }),
  );
  const seen = new Set<string>();
  return other
    .flatMap((list) => list ?? [])
    .filter((s) => distanceKm(s, near) <= 40)
    .filter((s) => !seen.has(s.name) && !!seen.add(s.name))
    .slice(0, 5);
}

// What is at a point tapped on the map: the named places right there, nearest
// first, and the town it is in (for a new Trip).
export async function whatIsHere(lat: number, lng: number, lang: Language): Promise<{ spots: Spot[]; city: string | null }> {
  const photon = new URL("https://photon.komoot.io/reverse");
  photon.search = new URLSearchParams({ lat: String(lat), lon: String(lng), limit: "8", radius: "0.15" }).toString();
  try {
    const response = await fetch(photon, { headers: { "User-Agent": USER_AGENT }, cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (response.ok) {
      const { features } = await response.json();
      const spots = spotsFromPhoton(features ?? [], lang);
      const p = features?.[0]?.properties;
      return { spots: spots.slice(0, 4), city: p?.city ?? p?.town ?? p?.village ?? null };
    }
  } catch {
    // Photon didn't answer: ask Nominatim below.
  }
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.search = new URLSearchParams({ lat: String(lat), lon: String(lng), format: "jsonv2", zoom: "18", addressdetails: "1", "accept-language": lang }).toString();
  try {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, cache: "no-store" });
    if (!response.ok) return { spots: [], city: null };
    const d = await response.json();
    const a = d?.address ?? {};
    const city = a.city ?? a.town ?? a.village ?? null;
    const spots = d?.name ? [{ name: d.name, kind: null, area: a.road ?? a.suburb ?? city, city, lat: Number(d.lat), lng: Number(d.lon) }] : [];
    return { spots, city };
  } catch {
    return { spots: [], city: null };
  }
}

async function photonSpots(url: URL, lang: Language): Promise<Spot[] | null> {
  try {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    return spotsFromPhoton((await response.json()).features ?? [], lang);
  } catch {
    return null;
  }
}

async function nominatimNear(q: string, near: { lat: number; lng: number }, lang: Language): Promise<Spot[]> {
  const d = 0.3;
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({
    q,
    format: "jsonv2",
    limit: "5",
    addressdetails: "1",
    bounded: "1",
    viewbox: [near.lng - d, near.lat + d, near.lng + d, near.lat - d].join(","),
    "accept-language": lang,
  }).toString();
  try {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, cache: "no-store" });
    if (!response.ok) return [];
    const results: { name?: string; lat: string; lon: string; address?: Record<string, string> }[] = await response.json();
    return results
      .filter((r) => r.name)
      .map((r) => {
        const a = r.address ?? {};
        const city = a.city ?? a.town ?? a.village ?? null;
        return { name: r.name!, kind: null, area: a.road ?? a.suburb ?? city, city, lat: Number(r.lat), lng: Number(r.lon) };
      });
  } catch {
    return [];
  }
}
