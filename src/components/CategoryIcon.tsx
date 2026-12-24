// A small line icon for each Built-in Category (named in either language);
// other Categories show their first letter.
const PATHS: Record<string, string> = {
  housing: "M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5",
  groceries: "M3 4h2l2.2 11h10.6L20 7H6.4M9 20h.01M17 20h.01",
  eatingOut: "M5 8h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 9h1.5a2.5 2.5 0 0 1 0 5H16M4 21h14",
  transport: "M7 4h10a3 3 0 0 1 3 3v9H4V7a3 3 0 0 1 3-3zM4 11h16M7.5 19v-3M16.5 19v-3",
  phone: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2",
  goingOut: "M9 17V5l10-2v12M9 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM19 15a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  flat: "M4 13a2 2 0 0 1 4 0v1h8v-1a2 2 0 0 1 4 0v5H4zM6 11V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3M6 18v2M18 18v2",
  health: "M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10zM12 9v5M9.5 11.5h5",
  studies: "M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z",
  other: "M6 12h.01M12 12h.01M18 12h.01",
  accommodation: "M3 19V7M3 15h18v4M21 19v-6a3 3 0 0 0-3-3h-7v5M7 12h.01",
  food: "M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M17 3c-2.5 2.5-2.5 6.5 0 8v10",
  drinks: "M6 4h12l-6 8zM12 12v7M8 20h8",
  tickets: "M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10",
};

const KEYS: Record<string, keyof typeof PATHS> = {
  Stanovanje: "housing", Housing: "housing",
  Namirnice: "groceries", Groceries: "groceries",
  "Jelo vani": "eatingOut", "Eating out": "eatingOut",
  Prijevoz: "transport", Transport: "transport",
  "Mobitel i internet": "phone", "Phone and internet": "phone",
  Izlasci: "goingOut", "Going out": "goingOut",
  "Stvari za stan": "flat", "Things for the flat": "flat",
  "Zdravlje i osiguranje": "health", "Health and insurance": "health",
  Studij: "studies", Studies: "studies",
  Ostalo: "other", Other: "other",
  Smještaj: "accommodation", Accommodation: "accommodation",
  Hrana: "food", Food: "food",
  Piće: "drinks", Drinks: "drinks",
  "Ulaznice i aktivnosti": "tickets", "Tickets and activities": "tickets",
};

export function CategoryIcon({ name, builtIn }: { name: string; builtIn: boolean }) {
  const key = builtIn ? KEYS[name] : undefined;
  if (!key) return <b aria-hidden>{name[0]?.toUpperCase()}</b>;
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[key]} />
    </svg>
  );
}
