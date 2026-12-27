import { describe, expect, it } from "vitest";
import { placeLabel, placesFromNominatim } from "@/plan";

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
