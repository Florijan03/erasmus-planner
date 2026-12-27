import "server-only";
import { cacheLife } from "next/cache";
import { placesFromNominatim, type Language, type Place } from "@/plan";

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
