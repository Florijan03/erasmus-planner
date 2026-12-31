import { describe, expect, it } from "vitest";
import { kindTranslations, placeWords, withoutCaseEnding } from "@/plan";

describe("searching by what a Student types", () => {
  it("tries a Trip name's words that could be a place, the likeliest first", () => {
    expect(placeWords("Doček u Madridu")).toEqual(["Madridu"]);
    expect(placeWords("Vikend na Ibizi")).toEqual(["Ibizi"]);
    expect(placeWords("Erasmus trip to Porto and Braga")).toEqual(["Porto", "Braga"]);
    expect(placeWords("Ljeto u Porto")).toEqual(["Porto"]);
    expect(placeWords("Izlet u Rim")).toEqual(["Rim"]);
    expect(placeWords("u na i")).toEqual([]);
  });

  it("takes a Croatian case ending off a name", () => {
    expect(withoutCaseEnding("Madridu")).toEqual(["Madrid", "Madrida"]);
    expect(withoutCaseEnding("Barcelonu")).toContain("Barcelona");
    expect(withoutCaseEnding("Ibizi")).toEqual(["Ibiza"]);
    expect(withoutCaseEnding("Rim")).toEqual([]);
  });

  it("says a kind of place in the languages of other countries", () => {
    expect(kindTranslations("katedrala")).toContain("catedral");
    expect(kindTranslations("Katedrala Sevilla")).toContain("catedral Sevilla");
    expect(kindTranslations("tržnica")).toContain("mercado");
    expect(kindTranslations("Alhambra")).toEqual([]);
  });
});
