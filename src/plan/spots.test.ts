import { describe, expect, it } from "vitest";
import { distanceKm, spotsFromPhoton, tripsNear } from "@/plan";

const feature = (name: string | undefined, value: string, extra: Record<string, string> = {}) => ({
  geometry: { coordinates: [-3.5881, 37.1761] as [number, number] },
  properties: { name, osm_key: "historic", osm_value: value, city: "Granada", ...extra },
});

describe("places near a Trip", () => {
  it("keeps named places with their kind and area", () => {
    const [alhambra] = spotsFromPhoton([feature("Alhambra", "castle", { district: "Centro" })]);
    expect(alhambra).toEqual({ name: "Alhambra", kind: "dvorac", area: "Centro", city: "Granada", lat: 37.1761, lng: -3.5881 });
  });

  it("drops places without a name and the same place twice", () => {
    const spots = spotsFromPhoton([feature(undefined, "house"), feature("Alhambra", "castle"), feature("Alhambra", "castle")]);
    expect(spots.map((s) => s.name)).toEqual(["Alhambra"]);
  });

  it("leaves an unknown kind out rather than guess", () => {
    expect(spotsFromPhoton([feature("Nešto", "yes")])[0].kind).toBeNull();
  });

  it("finds the Trips near a point, nearest first", () => {
    const granada = { id: "g", lat: 37.1773, lng: -3.5986 };
    const sevilla = { id: "s", lat: 37.3891, lng: -5.9845 };
    const alhambra = { lat: 37.1761, lng: -3.5881 };
    expect(distanceKm(granada, alhambra)).toBeLessThan(2);
    expect(tripsNear([sevilla, granada], alhambra).map((t) => t.id)).toEqual(["g"]);
    expect(tripsNear([sevilla, granada], alhambra, 300).map((t) => t.id)).toEqual(["g", "s"]);
  });
});
