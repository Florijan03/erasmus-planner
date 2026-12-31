// Searching for places by what a Student types, which is often not the
// place's own name: a Trip's name ("Doček u Madridu"), a Croatian case
// ending ("Barcelonu") or a Croatian word for a kind of place ("katedrala").

// Words in a Trip's name that are never the place.
const NOT_PLACES = new Set([
  "u", "na", "i", "za", "do", "od", "po", "s", "sa", "iz", "kod", "uz", "the", "in", "to", "at", "of", "and", "a",
  "putovanje", "put", "izlet", "vikend", "praznici", "doček", "docek", "nova", "nove", "godine", "godina", "rođendan",
  "ljeto", "zima", "proljeće", "jesen", "ljetovanje", "zimovanje", "praznik", "uskrs", "božić", "festival", "maturalac",
  "erasmus", "trip", "weekend", "holiday", "holidays", "summer", "winter", "new", "year", "years", "eve", "visit", "posjet",
]);

// The words of a name to try one by one when the whole name finds nothing,
// the likeliest place first: capitalised words (but the first, which is
// capitalised anyway), then longer ones.
export function placeWords(query: string): string[] {
  const words = query
    .split(/[\s,.;:!?()"'„“”/–-]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !NOT_PLACES.has(w.toLowerCase()));
  const unique = [...new Set(words)];
  const first = query.trim().split(/\s+/)[0];
  const capital = (w: string) => w !== first && w[0] !== w[0].toLowerCase();
  return unique.sort((a, b) => Number(capital(b)) - Number(capital(a)) || b.length - a.length).slice(0, 3);
}

// A Croatian case ending taken off a place's name, as a guess at its own
// form: "Madridu" → "Madrid", "Barcelonu" → "Barcelona", "Parizu" → "Pariz".
export function withoutCaseEnding(word: string): string[] {
  const out: string[] = [];
  if (word.length < 5) return out;
  if (/u$/i.test(word)) out.push(word.slice(0, -1), word.slice(0, -1) + "a");
  else if (/(om|em)$/i.test(word)) out.push(word.slice(0, -2));
  else if (/i$/i.test(word)) out.push(word.slice(0, -1) + "a");
  return out;
}

// Common Croatian (and English) words for kinds of places, in the languages
// of the countries Students travel to most, so "katedrala" in Granada also
// finds "Catedral de Granada".
const KIND_WORDS: [string[], string[]][] = [
  [["katedrala", "katedralu", "cathedral"], ["cathedral", "catedral", "cattedrale", "cathédrale", "Kathedrale", "Dom", "Sé"]],
  [["crkva", "crkvu", "church"], ["church", "iglesia", "chiesa", "église", "Kirche", "igreja", "basílica"]],
  [["muzej", "museum"], ["museum", "museo", "musée", "museu", "Museum"]],
  [["tržnica", "tržnicu", "market"], ["market", "mercado", "mercato", "marché", "Markt", "mercat"]],
  [["trg", "square"], ["square", "plaza", "piazza", "place", "Platz", "praça", "plaça"]],
  [["plaža", "plažu", "beach"], ["beach", "playa", "spiaggia", "plage", "Strand", "praia", "platja"]],
  [["dvorac", "castle"], ["castle", "castillo", "castello", "château", "Schloss", "Burg", "castelo"]],
  [["vidikovac", "viewpoint"], ["viewpoint", "mirador", "belvedere", "miradouro", "Aussichtspunkt"]],
  [["park"], ["park", "parque", "parco", "parc"]],
  [["kolodvor", "stanica", "station"], ["station", "estación", "stazione", "gare", "Bahnhof", "estação"]],
  [["palača", "palaču", "palace"], ["palace", "palacio", "palazzo", "palais", "Palast", "palácio"]],
  [["most", "bridge"], ["bridge", "puente", "ponte", "pont", "Brücke"]],
];

// The same search with a kind of place said in other languages, keeping
// the rest of what was typed ("katedrala Sevilla" → "catedral Sevilla", …).
// Empty when nothing typed is such a word.
export function kindTranslations(query: string): string[] {
  const words = query.trim().split(/\s+/);
  for (const [i, word] of words.entries()) {
    const entry = KIND_WORDS.find(([own]) => own.includes(word.toLowerCase()));
    if (!entry) continue;
    return entry[1]
      .filter((other) => other.toLowerCase() !== word.toLowerCase())
      .map((other) => [...words.slice(0, i), other, ...words.slice(i + 1)].join(" "));
  }
  return [];
}
