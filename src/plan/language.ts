// The languages the app speaks. Croatian is the default.
export type Language = "hr" | "en";

export const LANGUAGES: Language[] = ["hr", "en"];

export function isLanguage(value: unknown): value is Language {
  return value === "hr" || value === "en";
}
