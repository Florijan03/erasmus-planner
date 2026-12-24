import type { Language } from "@/plan";

// English names for the Built-in Categories as seeded. A name the Admin has
// changed has no entry here and is shown as typed.
const ENGLISH: Record<string, string> = {
  Stanovanje: "Housing",
  Namirnice: "Groceries",
  "Jelo vani": "Eating out",
  Prijevoz: "Transport",
  "Mobitel i internet": "Phone and internet",
  Izlasci: "Going out",
  "Stvari za stan": "Things for the flat",
  "Zdravlje i osiguranje": "Health and insurance",
  Studij: "Studies",
  Ostalo: "Other",
  Smještaj: "Accommodation",
  Hrana: "Food",
  Piće: "Drinks",
  "Ulaznice i aktivnosti": "Tickets and activities",
};

export function builtInCategoryName(name: string, lang: Language): string {
  return lang === "en" ? (ENGLISH[name] ?? name) : name;
}
