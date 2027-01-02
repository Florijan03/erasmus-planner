// Where a Trip goes, for the map.
export type Place = {
  name: string;
  country: string | null;
  countryCode?: string; // two letters, lower case (pt, es), for the stay's time zone
  region?: string; // to tell apart places of the same name, e.g. Lisbon, Maine
  lat: number;
  lng: number;
};

type NominatimResult = {
  name?: string;
  lat: string;
  lon: string;
  address?: { country?: string; country_code?: string; state?: string; [part: string]: string | undefined };
};

// Places from an OpenStreetMap (Nominatim) search: name, country and
// position. The same place found twice (a city and its centre) is kept once.
export function placesFromNominatim(results: NominatimResult[]): Place[] {
  const places: Place[] = [];
  for (const r of results) {
    const name = r.name?.trim();
    if (!name) continue;
    const country = r.address?.country ?? null;
    if (places.some((p) => p.name === name && p.country === country)) continue;
    const region = country && r.address?.state !== name ? r.address?.state : undefined;
    const code = r.address?.country_code?.toLowerCase();
    places.push({
      name,
      country,
      ...(region ? { region } : {}),
      ...(code && /^[a-z]{2}$/.test(code) ? { countryCode: code } : {}),
      lat: Number(r.lat),
      lng: Number(r.lon),
    });
  }
  return places;
}

export function placeLabel(place: Place): string {
  return [place.name, place.region, place.country].filter(Boolean).join(", ");
}

// A place near a Trip, found by its name or by tapping the map: a castle, a
// church, a street. `kind` and `area` help tell apart places of the same name.
export type Spot = { name: string; kind: string | null; area: string | null; city: string | null; lat: number; lng: number };

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    osm_key?: string;
    osm_value?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    town?: string;
    village?: string;
  };
};

const KINDS: Record<string, [string, string]> = {
  castle: ["dvorac", "castle"],
  palace: ["palača", "palace"],
  cathedral: ["katedrala", "cathedral"],
  church: ["crkva", "church"],
  place_of_worship: ["crkva", "place of worship"],
  monastery: ["samostan", "monastery"],
  museum: ["muzej", "museum"],
  gallery: ["galerija", "gallery"],
  attraction: ["znamenitost", "attraction"],
  monument: ["spomenik", "monument"],
  memorial: ["spomen-obilježje", "memorial"],
  viewpoint: ["vidikovac", "viewpoint"],
  tower: ["toranj", "tower"],
  park: ["park", "park"],
  garden: ["vrt", "garden"],
  square: ["trg", "square"],
  beach: ["plaža", "beach"],
  bridge: ["most", "bridge"],
  theatre: ["kazalište", "theatre"],
  restaurant: ["restoran", "restaurant"],
  cafe: ["kafić", "café"],
  bar: ["bar", "bar"],
  pub: ["pub", "pub"],
  fast_food: ["brza hrana", "fast food"],
  marketplace: ["tržnica", "market"],
  hotel: ["hotel", "hotel"],
  hostel: ["hostel", "hostel"],
  stadium: ["stadion", "stadium"],
  zoo: ["zoološki vrt", "zoo"],
  house: ["kuća", "house"],
};

// Places from a Photon search or reverse lookup, named ones only, in order.
// The same name in the same area is kept once.
export function spotsFromPhoton(features: PhotonFeature[], lang: "hr" | "en" = "hr"): Spot[] {
  const spots: Spot[] = [];
  for (const f of features) {
    const p = f.properties;
    const name = p.name?.trim();
    if (!name) continue;
    const city = p.city ?? p.town ?? p.village ?? null;
    const street = p.street ? [p.street, p.housenumber].filter(Boolean).join(" ") : null;
    const area = [street, p.district ?? p.locality].filter(Boolean).join(", ") || city;
    const kind = p.osm_value ? (KINDS[p.osm_value]?.[lang === "en" ? 1 : 0] ?? null) : null;
    if (spots.some((s) => s.name === name && s.area === area)) continue;
    const [lng, lat] = f.geometry.coordinates;
    spots.push({ name, kind, area, city, lat, lng });
  }
  return spots;
}

// Distance between two points in kilometres (haversine).
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// How far a Trip is likely to go from the stay: a weekend's or a holiday's
// travel. A place of the same name farther away is seldom the one meant.
const WITHIN_REACH_KM = 3000;

// Places found by a Trip's name with those within reach of the stay first,
// each group in the search's own order (Braga in Portugal before Braga in
// Brazil, for a stay in Lisbon).
export function nearFirst<T extends { lat: number; lng: number }>(places: T[], home: { lat: number; lng: number } | null): T[] {
  if (!home) return places;
  const near = places.filter((place) => distanceKm(place, home) <= WITHIN_REACH_KM);
  return [...near, ...places.filter((place) => !near.includes(place))];
}

// The Trips whose place is within `maxKm` of a point, nearest first.
export function tripsNear<T extends { lat: number; lng: number }>(trips: T[], point: { lat: number; lng: number }, maxKm = 40): T[] {
  return trips
    .map((trip) => ({ trip, km: distanceKm(trip, point) }))
    .filter(({ km }) => km <= maxKm)
    .sort((a, b) => a.km - b.km)
    .map(({ trip }) => trip);
}
