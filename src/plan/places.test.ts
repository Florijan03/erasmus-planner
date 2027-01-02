import { describe, expect, it } from "vitest";
import { nearFirst, placeLabel, placesFromNominatim, type Place } from "@/plan";

describe("places found by name", () => {
  it("are read as name, country and position, without repeats", () => {
    const found = placesFromNominatim([
      { name: "Lisabon", lat: "38.7077", lon: "-9.1365", address: { city: "Lisabon", country: "Portugal" } },
      { name: "Lisabon", lat: "38.7100", lon: "-9.1400", address: { city: "Lisabon", country: "Portugal" } },
      { name: "Lisbon", lat: "44.03", lon: "-70.1", address: { town: "Lisbon", state: "Maine", country: "Sjedinjene Američke Države" } },
      { name: "", lat: "1", lon: "1", address: {} },
    ]);
    expect(found).toEqual([
      { name: "Lisabon", country: "Portugal", lat: 38.7077, lng: -9.1365 },
      { name: "Lisbon", country: "Sjedinjene Američke Države", lat: 44.03, lng: -70.1, region: "Maine" },
    ]);
  });

  it("are shown with their country", () => {
    expect(placeLabel({ name: "Lisabon", country: "Portugal", lat: 0, lng: 0 })).toBe("Lisabon, Portugal");
    expect(placeLabel({ name: "Lisbon", country: "SAD", region: "Maine", lat: 0, lng: 0 })).toBe("Lisbon, Maine, SAD");
    expect(placeLabel({ name: "Atlantida", country: null, lat: 0, lng: 0 })).toBe("Atlantida");
  });
});

describe("places found by a Trip's name, for a stay in Lisbon", () => {
  const lisbon = { lat: 38.72, lng: -9.14 };
  const braga = (country: string, lat: number, lng: number): Place => ({ name: "Braga", country, lat, lng });
  const brazil = braga("Brazil", -4.3, -39.0);
  const portugal = braga("Portugal", 41.55, -8.42);
  const spain = { name: "Porto", country: "Spain", lat: 42.15, lng: -6.86 };

  it("puts the places within reach of the stay before those on other continents", () => {
    expect(nearFirst([brazil, portugal], lisbon)).toEqual([portugal, brazil]);
  });

  it("keeps the search's own order among the places within reach", () => {
    expect(nearFirst([spain, brazil, portugal], lisbon)).toEqual([spain, portugal, brazil]);
  });

  it("keeps the order as it is without a stay city on the map", () => {
    expect(nearFirst([brazil, portugal], null)).toEqual([brazil, portugal]);
  });
});

describe("a place's country code", () => {
  it("is kept in lower case when Nominatim gives it", () => {
    const [aveiro] = placesFromNominatim([
      { name: "Aveiro", lat: "40.64", lon: "-8.65", address: { country: "Portugal", country_code: "PT", state: "Aveiro" } },
    ]);
    expect(aveiro.countryCode).toBe("pt");
  });
});
