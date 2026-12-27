// Where a Trip goes, for the map.
export type Place = {
  name: string;
  country: string | null;
  region?: string; // to tell apart places of the same name, e.g. Lisbon, Maine
  lat: number;
  lng: number;
};

type NominatimResult = {
  name?: string;
  lat: string;
  lon: string;
  address?: { country?: string; state?: string; [part: string]: string | undefined };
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
    places.push({ name, country, ...(region ? { region } : {}), lat: Number(r.lat), lng: Number(r.lon) });
  }
  return places;
}

export function placeLabel(place: Place): string {
  return [place.name, place.region, place.country].filter(Boolean).join(", ");
}
