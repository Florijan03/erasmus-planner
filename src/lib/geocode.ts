import "server-only";
import { cacheLife } from "next/cache";
import { distanceKm, placesFromNominatim, spotsFromPhoton, type Language, type Place, type Spot } from "@/plan";

// Finding places by name with OpenStreetMap's Nominatim, from the server
// (its usage policy: an identifying User-Agent, at most one request a second;
// this app asks only when a Trip is saved or a place is looked up).
const USER_AGENT = "erasmus-planer/1.0 (+https://erasmus-planner.vercel.app)";

export async function searchPlaces(query: string, lang: Language): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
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

// Where the Erasmus Stay's city is: home on the map. It doesn't move, so it
// is looked up once and kept.
export async function cityPlace(city: string): Promise<Place | null> {
  "use cache";
  cacheLife("max");
  const [place] = await searchPlaces(city, "hr");
  return place ?? null;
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
  if (spots) return spots.filter((s) => distanceKm(s, near) <= 40).slice(0, 5);
  return nominatimNear(q, near, lang);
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
