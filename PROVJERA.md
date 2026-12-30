# Provjera aplikacije Erasmus planer

Datum: 30. 12. 2026. · Provjereno na lokalnom Supabaseu (`127.0.0.1:54321`, baza `127.0.0.1:54322`) s izmišljenim studentima iz `supabase/seed.sql` (Ana – admin, Marko, Iva). Produkcijska baza nije dirana: bez `--linked`, `--remote`, `supabase link`, `db push` i `npm run test:db`. Prije svakog pokretanja testova `scripts/check-local-env.mjs` provjeri da su sve Supabase veze lokalne.

Korišteni skillovi: **webapp-testing** (Python Playwright, izviđanje pa akcija). Skillovi „web-provjera“ i „web-design-guidelines“ nisu instalirani, pa je dizajn ocijenjen ručno sa snimki.

## Nakon popravaka (30. 12. 2026., lokalno, još nije objavljeno)

| Nalaz | Što je napravljeno | Provjera |
|---|---|---|
| **K1** Više na mobitelu | `Panes.tsx`: popis je samo stranica popisa (troskovi, putovanja, vise). Stranice pod „Više“ na laptopu nemaju gumb za skrivanje popisa (kao i prije); sadržaj im je 44 px više, bez praznog reda na vrhu (kao kod troška i putovanja). | `flows.py more` 5 / 5 ✅ |
| **K2** Ovlasti | Nova migracija `0029_explicit_grants.sql`: oduzima sve ovlasti ulogama `anon` i `authenticated` i vraća točno ono što 0003–0028 daju; nove tablice ne dobivaju ništa same od sebe. Test `supabase/tests/06_grants.sql` (14 provjera). **Na produkciji primijenjeno 30. 12.** (uz odobrenje). Prije primjene pročitane su ovlasti na produkciji: rupe ondje nije bilo (`students` je dopuštao samo `display_name` i `language`), sve ostalo odgovaralo je 0029, a jedina razlika bio je `TRUNCATE` na svim tablicama, koji je sad oduzet. | pgTAP lokalno 6 / 6 datoteka ✅, `rls.py` 20 / 20 ✅ |
| **V1** Neuspjelo spremanje | Vlastita stranica greške (`src/app/error.tsx`, `global-error.tsx`) na hrvatskom/engleskom s „Pokušaj ponovno“ i „Prijavi se ponovno“. Bez interneta forme se uopće ne šalju i traka kaže „Nije spremljeno jer nema interneta. Upisano je ostalo…“. Forme troška, stavke plana i datuma kod greške servera ili istekle prijave ostaju s upisanim i porukom (`keepOnFailure`). | `edge.py` bez mreže / greška servera / istekla sesija ✅ |
| **V1b** (nađeno usput) | Nakon **bilo koje** poruke o grešci u formi troška (npr. „Iznos upiši kao broj“) nestala je odabrana kategorija (React je resetirao formu, a stanje je ostalo). Te tri forme sad se šalju bez resetiranja (`sendKeeping`). | ručna provjera ✅, `edge.py` ✅ |
| **V2** Prevelik iznos | Najviše 1.000.000 € (`MAX_AMOUNT`), poruka „Iznos je prevelik: najviše 1.000.000 €.“ | `edge.py`, unit test ✅ |
| **V3** + preko iznosa | Pravilo razmaka ispod + bilo je slabije od pravila za aplikaciju s trakom na dnu; sad vrijedi i ondje. | 4 ekrana na 360 px, ništa prekriveno ✅ |
| **S1** „tinapravio“ | „ti · napravio/la putovanje“ | ✅ |
| **S2** iznos 0 | Odbija se: „Iznos mora biti veći od 0.“ | `edge.py` ✅ |
| **S3** karta se ne učita | Greška se hvata; okvir karte kaže „Karta se nije učitala. Provjeri vezu i otvori stranicu ponovno.“ | `edge.py` ✅ |
| **S4** „početka boravk“ | Ispod 380 px mjeseci su jedan ispod drugoga (font ostaje 16 px da iPhone ne zumira). | ✅ |
| **S5** „od 114 €“ | „plaćeno 0,00 od 113,90 €“ | ✅ |
| **S6** „danas“ po UTC-u | Računa se po srednjoeuropskom vremenu. | ✅ |
| **S7** Date.now() u razvoju | Nije popravljeno: izvor u korijenskom layoutu nisam pouzdano našao; poruka postoji samo u razvoju. | ⬜ |
| **S8** e-mail admina u 0002 | Samo napomena, bez promjene. | — |

**Drugi krug (navigacija i dizajn, po tvom odabiru):**

| Prijedlog | Što je napravljeno | Provjera |
|---|---|---|
| Nav 1 mjesto u popisu | NavHistory pamti koliko je ekran bio pomaknut u trenutku dodira i vraća to pri povratku (i nakon spremanja). | `flows.py nav` ✅ (s 1302 px natrag na isto mjesto) |
| Nav 2 nova kategorija | „+ nova“ u formi troška otvara malu karticu; kategorija se napravi (zajednička s onima koji nose trošak) i odmah odabere, upisano ostaje. | `flows.py nav` ✅ |
| Nav 3 Vrati iz koša | Poruka „Najam sobe je u Košu · Vrati“ (iz kartice troška i iz forme); Vrati ga odmah vraća. | `flows.py nav` ✅ |
| Nav 4 imena za natrag | Link za natrag nosi naslov ekrana na koji vodi („‹ Najam sobe“), a „Natrag“ samo kad naslov nije poznat. | `flows.py nav` ✅ |
| Nav 5 „Spremi mjesto“ | Bez promjene: gumb je već onemogućen dok mjesto nije odabrano (55 % prozirnosti) – na snimci sam to krivo pročitao. | — |
| Nav 6 Spremljeno | Poruka „Spremljeno · Najam sobe“ nakon spremanja troška. | `flows.py nav` ✅ |
| Dizajn 2 legenda | Legenda mjeseci ima i „ukupno“ (sivi broj). | snimke ✅ |
| Dizajn 3 tablet | Od 640 do 1023 px stupac je širok 640 px, traka pločica ide preko cijelog zaslona, + je uz rub stupca. | snimke na 768 px ✅ |
| Dizajn 4 Pregled na laptopu | Nije napravljeno: to je novi raspored ekrana; predlažem prvo prijedlog (preview) da odabereš. | ⬜ |

Testovi nakon drugog kruga: unit 197 / 197, pgTAP lokalno 6 / 6, `rls.py` 20 / 20, `flows.py` 34 / 34 (odabir grada na karti jednom je pao jer klik ide na fiksno mjesto prije nego što se karta u softverskom iscrtavanju nacrta; pokrenut ponovno dvaput prolazi), `edge.py` 42 / 42, `screens.py` 160 / 160, `clickall.py` 30 / 30. Dev server u zapisu povremeno javlja „Cannot call write after a stream was destroyed“ kad test prekine učitavanje usred slanja – to je dev način, ne aplikacija.

Usput: preglednik traži `/favicon.ico`, kojeg nema (aplikacija koristi `/icon`) – svaki put 404 u konzoli. Sitno.

## Zaključak (prvi pregled, prije popravaka)

**Nije spremno za objavu kakvo jest.** Sprječavaju to dvije stvari:

1. **Na mobitelu (do 1023 px) se ne mogu otvoriti Kategorije, Izvoz plana, Koš, Postavke ni Admin.** Svaki od tih linkova prikaže ponovno popis „Više“. To vrijedi od commita b666f41 (28. 12. 2026.).
2. **Ovlasti u bazi nisu zapisane u migracijama.** Na bazi koja nove tablice po zadanom daje ulozi `authenticated` (kao lokalni Supabase), student sam sebi može postaviti `is_admin = true` i tako dobiti admin prava. Na produkciji ovo nisam mogao provjeriti, jer bi trebalo čitati produkcijsku bazu.

Ostalo radi dobro. Svi glavni tokovi (troškovi, putovanja, plan po danima, premještanje, karta) spremaju se ispravno i ostaju spremljeni nakon osvježavanja. Odvojenost podataka među studentima drži. Na 160 snimki nema vodoravnog pomicanja, odrezanog teksta ni grešaka u konzoli. Treba ipak popraviti ponašanje kod neuspjelog spremanja (bez interneta, greška servera, istekla sesija).

## Greške po ozbiljnosti

### Kritično

**K1. Na mobitelu se stranice pod „Više“ ne otvaraju**
- Koraci: na mobitelu (ili prozoru užem od 1024 px) otvori Više → dodirni Kategorije (ili Izvoz plana, Koš, Postavke, Admin).
- Očekivano: otvori se ta stranica. Stvarno: adresa se promijeni u `/kategorije`, ali na ekranu ostaje popis „Više“.
- Uzrok: `src/components/Panes.tsx:49`. Za dio „Više“ svaka stranica ima samo jedan segment (`["kategorije"]`), pa je `segments.length <= 1` proglasi popisom (`index`). Na mobitelu se tada glavni dio sakrije (`globals.css`, `.panes[data-at="index"] > .pane-main { display: none }`).
- Popravak: popis neka bude samo stranica samog popisa, npr. `const index = segments.length === 0 || (segments.length === 1 && ["troskovi", "putovanja", "vise"].includes(segments[0]));`. Dodati i test (`tests/e2e/flows.py more` već pada i nakon popravka treba proći).

**K2. Student može sam sebi dati admina (ovisi o zadanim ovlastima baze)**
- Koraci (lokalno): prijavi se kao Marko → `PATCH /rest/v1/students?id=eq.<Markov id>` s `{"is_admin": true}` uz Markov token. Odgovor je 200, a u bazi je `is_admin = true`. Nakon toga Marko čita i mijenja pozivnice.
- Isto pokazuju pgTAP testovi u `supabase/tests/01_students_and_stays.sql`: lokalno padaju provjere 11 („a Student cannot make themselves Admin“) i 15 (posljedica provjere 11).
- Uzrok: migracije nigdje ne oduzimaju ovlasti koje Supabase po zadanom daje (`alter default privileges … grant all … to authenticated`), nego se oslanjaju na to da ih projekt nema. Lokalno `authenticated` ima `UPDATE` na svim stupcima tablice `students`, a RLS pravilo „students change their own name“ dopušta izmjenu vlastitog retka.
- Popravak: nova migracija koja izričito oduzme pa dodijeli samo potrebno, npr. `revoke insert, update, delete on all tables in schema public from anon, authenticated;` pa postojeći `grant`-ovi iz migracija 0003, 0015, 0016, 0028… ponovo. Najmanje treba `revoke update on public.students from authenticated; grant update (display_name, language) on public.students to authenticated;`. Prije toga uz tvoje odobrenje samo pročitati `information_schema.column_privileges` na produkciji.

### Važno

**V1. Neuspjelo spremanje sruši ekran na englesku poruku, a upisano se izgubi**
- Koraci: Novi trošak → upiši naziv i iznos → isključi internet → Spremi. Isto se dogodi kad poslužitelj vrati grešku 500 ili kad sesija istekne prije spremanja.
- Stvarno: cijela stranica postane Next.js-ova „This page couldn't load · Reload / Back“, na engleskom, a forma i upisano nestanu. Kod isteka sesije nema ni preusmjeravanja na prijavu. Ništa se ne spremi napola, to je dobro.
- Napomena: aplikacija prije toga ispravno pokaže traku „Bez interneta: … Promjene se ne mogu spremiti …“, ali Spremi je i dalje moguće stisnuti.
- Uzrok: nema `error.tsx` ni `global-error.tsx` ni u jednom dijelu `src/app`. Forme (npr. `src/app/(costs)/trosak/CostForm.tsx:106`, `useActionState`) ne hvataju grešku samog poziva akcije.
- Popravak:
  - `error.tsx` po dijelovima i `global-error.tsx`, na hrvatskom, s „Pokušaj ponovno“;
  - u formama uhvatiti neuspjeh poziva i ostaviti upisano s porukom;
  - dok nema interneta onemogućiti ili upozoriti na gumbu Spremi;
  - kod isteka sesije poslati na `/prijava`.

**V2. Prevelik iznos javlja „Spremanje nije uspjelo. Pokušaj ponovno.“**
- Koraci: Novi trošak → iznos `30.000.000` → Spremi.
- Stvarno: baza odbije iznos jer je `amount_cents` tipa `integer` (najviše 21.474.836,47 €), a poruka savjetuje ponovni pokušaj koji nikad neće uspjeti.
- Uzrok: `src/app/(costs)/trosak/actions.ts:79–80` provjerava samo oblik iznosa, ne i najveću vrijednost.
- Popravak: gornja granica (npr. 1.000.000 €) s porukom „Iznos je prevelik“, i isto u formi.

**V3. Na 360 px gumb + prekriva iznos zadnjeg troška**
- Koraci: telefon širine 360 px (aplikacija na početnom zaslonu) → Troškovi → pomakni do kraja.
- Stvarno: okrugli + stoji preko „34,50 €“ zadnjeg retka (`tests/e2e/out/fab-360.png`).
- Popravak: veći razmak ispod zadnjeg retka (`globals.css`, uz `.add-cost`, npr. `padding-bottom: calc(var(--tabbar) + 96px)` na stranicama s +).

### Sitno

- **S1. „tinapravio/la putovanje“ bez razmaka.** U Uredi putovanje, pod Tko ide. Mjesto: `src/app/(trips)/putovanje/[id]/uredi/screen.tsx:94` (`<small>` odmah iza imena). Popravak: razmak ili „ · “ ispred.
- **S2. Trošak od 0 € sprema se bez upozorenja.** Iznos `0` prolazi, a nastane trošak od 0,00 €. Treba odlučiti je li to dopušteno; ako nije, odbiti 0 u `actions.ts:80`. Ako jest, zadržati, a moj test u `edge.py` tada promijeniti tvojom odlukom.
- **S3. Kad se karta ne učita, ostane prazan plavi okvir bez poruke.** Uz to nastaje neuhvaćena greška „Failed to fetch“: `src/components/TripMap.tsx:29` dohvaća stil karte bez `try/catch`, a isto vrijedi za `startMap` u `PlaceMaps.tsx:61`. Popis putovanja i plana i dalje radi. Popravak: uhvatiti grešku i pokazati „Karta se nije učitala“ s „Pokušaj ponovno“.
- **S4. Na 360 px odrezan je tekst u izborniku mjeseca.** Prikazuje se „početka boravk“ (`CostForm.tsx:293`). Popravak: kraći tekst („početak“, „kraj“) ili izbornici jedan ispod drugoga.
- **S5. Na putovanju piše „plaćeno 0,00 od 114 €“.** Plaćeno je s centima, a ukupno zaokruženo (`src/components/TripPaid.tsx:19`). Bolje je oboje s centima ili oboje bez.
- **S6. „Danas“ na Putovanjima računa se po UTC-u.** `src/app/(trips)/putovanja/screen.tsx:53` koristi `new Date().toISOString()`, pa je u Španjolskoj između ponoći i 1 sat (ljeti 2) „danas“ još jučer.
- **S7. U razvoju svaka stranica javlja „Date.now() while prerendering“.** Dolazi iz `RootLayout` (`src/app/layout.tsx`), vjerojatno iz poslužiteljskog dijela koji je unutar `<Suspense>` (DeskBar / provjera sesije). Build prolazi i u produkciji se poruka ne vidi, ali pokazuje da se dio layouta ne može unaprijed iscrtati. Ukupno se pojavila 170 puta tijekom snimanja.
- **S8. Migracija `0002_seed_admin.sql` upisuje pravi e-mail admina.** Taj e-mail završi u svakoj bazi, i u lokalnoj, gdje ga vide testni admini. Nije sigurnosni problem, samo ga treba imati na umu.

## Kontrolna lista

Statusi: ✅ prošlo · ❌ palo · ⬜ nije provjereno

### Stranice (svaka snimljena na 360, 390, 768, 1024 i 1440 px, svijetla i tamna tema)
| Stranica | Prikaz i raspored | Napomena |
|---|---|---|
| Prijava `/prijava` | ⬜ | Google prijava se ne testira (vidi niže) |
| Pregled `/` | ✅ | mjeseci i iznosi točni (465 / 500 / 579 / 465 / 465 €, prosjek 495 €) |
| Troškovi `/troskovi` | ✅ / ❌ | ❌ V3 na 360 px |
| Novi trošak `/trosak/novi` | ✅ | S4 na 360 px |
| Trošak `/trosak/[id]` | ✅ | |
| Uredi trošak `/trosak/[id]/uredi` | ✅ | |
| Putovanja `/putovanja` (Vremenska crta, Kalendar, Karta) | ✅ | |
| Novo putovanje `/putovanje/novo` | ✅ | |
| Putovanje `/putovanje/[id]` (Troškovi) | ✅ | S5 |
| Plan `/putovanje/[id]?prikaz=plan` | ✅ | |
| Uredi putovanje `/putovanje/[id]/uredi` | ✅ / ❌ | S1 |
| Više `/vise` | ✅ | |
| Kategorije, Izvoz, Koš, Postavke, Admin | ✅ laptop · ❌ mobitel i 768 px | K1 |
| Izvoz u Excel `/izvoz/excel` | ⬜ | preuzimanje datoteke nije pokrenuto |

### Kartice, gumbi, forme, modali
| Stavka | Status |
|---|---|
| Svi gumbi i kartice na 15 stranica, mobitel i laptop (≈170 klikova bez grešaka i rušenja) | ✅ |
| Gumbi koji brišu, šalju ili spremaju (ispitani kroz tokove ispod; Pozovi, Ukloni, Odjava, Izvoz PDF/Excel nisu kliknuti) | ⬜ Pozovi, Ukloni, Odjava, Izvoz |
| Forma troška: naziv, iznos, učestalost, mjeseci, kategorija | ✅ |
| Forma troška: zajednički trošak i podjela (%, iznos) | ⬜ u pregledniku (izračun podjele pokriven unit testovima) |
| Forma putovanja: naziv, datumi u kalendaru, „Datume određujem kasnije“ + broj dana, sudionici | ✅ (sudionici ⬜) |
| Nova stavka plana (prozor), dan u formi | ✅ |
| ⋯ izbornik stavke: Uredi, Premjesti › dani, Obriši | ✅ Premjesti · ⬜ Obriši |
| Kartica stavke (klik na pin na karti) | ✅ |
| Kartica troška (klik na trošak), U koš | ✅ |
| Karta preko cijelog zaslona, ✕ | ✅ |
| Pitanje o mjestu novog putovanja | ✅ (prikazuje se; odabir mjesta ⬜) |

### Korisnički tokovi
| Tok | Status |
|---|---|
| Prijava testnog korisnika (samo razvoj) | ✅ |
| Testna prijava ne postoji u produkcijskom buildu (404) | ✅ |
| Dodavanje, uređivanje i brisanje troška, s osvježavanjem i provjerom u bazi | ✅ |
| Izrada putovanja bez datuma (broj dana) | ✅ |
| Izrada putovanja s datumima preko Nove godine | ✅ |
| Dodavanje stavke plana u dan | ✅ |
| Premještanje stavke po danima (⋯ → dan, → Bez dana) | ✅ |
| Označavanje stavke gotovom | ✅ |
| Odabir grada na karti → novo putovanje s mjestom | ✅ |
| Kraće datume → stavke idu u „Bez dana“ | ⬜ u pregledniku (pokriveno pgTAP testom `05_trip_plan.sql`, prolazi lokalno) |
| Odvojenost podataka (Iva ne vidi i ne mijenja Anino i Markovo) | ✅ |
| Student ne može postati admin | ❌ K2 |
| Otvaranje stranica pod Više na mobitelu | ❌ K1 |

### Rubni slučajevi
| Slučaj | Status |
|---|---|
| Bez podataka (Pregled, Troškovi, Putovanja) | ✅ |
| Jako puno podataka (400 troškova više, plan od 127 stavki; otvaranje 1,6–2,9 s) | ✅ |
| Dugi nazivi (trošak, stavka plana) | ✅ |
| č ć ž š đ u nazivu i pretrazi, i velikim slovima | ✅ |
| Iznos 0 | ❌ S2 (spremi se) |
| Negativan iznos, slova, tri decimale | ✅ (odbijeno s porukom) |
| Decimalni zarez i točka, tisuće s točkom | ✅ |
| Vrlo velik iznos | ❌ V2 |
| Kraj putovanja prije početka (poslano poslužitelju) | ✅ odbijeno s porukom |
| Prijelaz godine (putovanje 30. 12. – 2. 1., 3 noći, 4 dana plana) | ✅ |
| Dvostruki klik na Spremi i na Dodaj u plan | ✅ (spremi se jednom) |
| Spor internet | ✅ |
| Bez interneta | ❌ V1 (traka „Bez interneta“ ✅) |
| Greška servera | ❌ V1 |
| Istekla sesija | ❌ V1 (ništa se ne spremi ✅) |
| Karta koja se ne učita | ✅ popisi rade · ❌ S3 |

### Kod
| Provjera | Status |
|---|---|
| Lint | ✅ |
| Provjera tipova | ✅ |
| Build (produkcijski, s lokalnim vrijednostima zadanima u naredbi) | ✅ |
| Unit testovi (vitest) | ✅ 197 / 197 (nakon popravaka) |
| pgTAP lokalno (`npm run test:db:local`) | prije ❌ 1 od 5 datoteka (K2) · nakon ✅ 6 / 6 |
| Izračuni (iznosi, podjela, mjeseci, noći) | ✅ |
| Sve server akcije provjeravaju sesiju | ✅ |
| Obrada grešaka | ❌ V1 |

## Dodani testovi i rezultati

Svi testovi pokreću se samo nad lokalnim Supabaseom i `next dev`. Svaki počinje provjerom da su sve veze lokalne i vraća bazu na `seed.sql`.

| Datoteka | Što provjerava | Rezultat |
|---|---|---|
| `src/lib/devLogin.test.ts` | testna prijava samo u razvoju i samo s lokalnim Supabaseom | ✅ 4 / 4 |
| `src/plan/edge-cases.test.ts` | iznosi (zarez, točka, tisuće, 0, negativno, preveliko, najviše 1.000.000 €), podjela do centa, prikaz novca, datumi preko Nove godine i promjene sata | ✅ 12 / 12 |
| `scripts/check-prod-no-dev-login.mjs` (`npm run test:devlogin:prod`) | produkcijski build: `/razvoj/prijava` vraća 404 bez kolačića | ✅ 5 / 5 |
| `scripts/test-db-local.mjs` (`npm run test:db:local`) | pgTAP testovi na lokalnoj bazi | prije popravka ❌ 4 / 5 datoteka (K2) · nakon 0029 ✅ 6 / 6 |
| `supabase/tests/06_grants.sql` | ovlasti uloga: nitko ne mijenja `is_admin`, e-mail, vlasnika retka; bez prijave ništa | ✅ 14 / 14 (nakon 0029) |
| `tests/e2e/rls.py` | odvojenost podataka kroz API, s tokenom svakog studenta | prije ❌ 19 / 20 (K2) · nakon ✅ 20 / 20 |
| `tests/e2e/flows.py` | glavni tokovi s osvježavanjem i provjerom u bazi | prije ❌ 23 / 28 (5 × K1) · nakon ✅ 28 / 28 |
| `tests/e2e/edge.py` | rubni slučajevi | prije ❌ 35 / 40 (S2, V1 × 3, S3) · nakon ✅ 42 / 42 |
| `tests/e2e/screens.py` | 16 stranica × 5 širina × 2 teme: vodoravno pomicanje, odrezan tekst, tekst izvan ekrana, greške | ✅ 160 / 160 |
| `tests/e2e/clickall.py` | svaki gumb i kartica, mobitel i laptop | ✅ 30 / 30 stranica |
| `tests/e2e/inventory.py` | popis gumba, linkova i polja po stranici (izvor kontrolne liste) | — |
| `tests/e2e/navigation.py` | kamo vode spremanje, Natrag i tipka natrag (bilježi, ne ocjenjuje) | — |

Pokretanje: `npx supabase start` (OrbStack), `npm run dev`, pa `cd tests/e2e && python3 flows.py` (ili `rls.py`, `edge.py`, `screens.py`, `clickall.py`). Snimke i zbirne slike su u `tests/e2e/out/` (nije u gitu).

Pad testa nigdje nije prilagođen da prođe. Promijenio sam samo dva svoja očekivanja koja su bila kriva: zadani broj dana je 3, a ne 1, i selektori kalendara moraju se točno podudarati.

## Prijedlozi dizajna (poredano po učinku)

Na temelju snimki, u postojećem stilu (Kora: krem, tamnoplava, naranča, DM Serif Display i DM Sans).

1. **Poruke o grešci na hrvatskom i bez gubitka upisanog.**
   - Gdje: sve forme (V1).
   - Zašto smeta: student na engleskoj stranici izgubi ono što je upisao i ne zna je li išta spremljeno.
   - Što promijeniti: kartica u stilu aplikacije s „Nije spremljeno – nema interneta“ ili „Prijava je istekla – prijavi se ponovno“, uz zadržana polja.
   - Trud: srednji.
2. **Objasniti dva reda brojeva ispod mjeseci na Pregledu.**
   - Gdje: Pregled.
   - Zašto smeta: legenda kaže „plaćeno“ (zeleno) i „potrebno“ (crveno), a gornji sivi broj (465 €) nema oznaku, pa izgleda kao „plaćeno 465 €“ iako ništa nije plaćeno.
   - Što promijeniti: sivi red označiti („ukupno“) ili ga skloniti, a zeleni pokazati tek kad nešto plaćeno postoji.
   - Trud: mali.
3. **Tablet (768 px) koristi samo uski stupac.**
   - Gdje: sve stranice na 768 px.
   - Zašto smeta: sadržaj je širok oko 430 px, sa strana je prazno, a pruga s pločicama ide samo preko stupca.
   - Što promijeniti: od 768 px raspored s dva okna kao na laptopu, ili barem širi stupac (oko 640 px) i pruga preko cijele širine.
   - Trud: srednji.
4. **Pregled na laptopu je mali u kutu.**
   - Gdje: Pregled na 1024 i 1440 px.
   - Zašto smeta: naranča i mjeseci zauzimaju gornju trećinu lijevo, ostatak je prazan, a važni brojevi su sitni.
   - Što promijeniti: veći prikaz mjeseci (stupci po mjesecu s iznosima) i, ispod, popis troškova odabranog mjeseca.
   - Trud: srednji.
5. **Razmak za gumb + na malim telefonima.**
   - Gdje: Troškovi i Plan na 360 px (V3).
   - Zašto smeta: + prekriva iznos zadnjeg retka.
   - Što promijeniti: veći razmak na dnu popisa.
   - Trud: mali.
6. **Poruka kad se karta ne učita.**
   - Gdje: Putovanja → Karta i karta plana (S3).
   - Zašto smeta: prazan plavi okvir izgleda kao da se još učitava.
   - Što promijeniti: kratka poruka u okviru i „Pokušaj ponovno“.
   - Trud: mali.
7. **Iznos „0“ u formi troška izgleda kao upisana vrijednost.**
   - Gdje: Novi trošak.
   - Zašto smeta: velika nula (`0`) u polju izgleda kao upisani iznos, pa se može spremiti trošak od 0 €.
   - Što promijeniti: blijeđa nula kao placeholder i odbijanje nule (S2).
   - Trud: mali.
8. **Dosljedni linkovi za natrag.**
   - Gdje: Uredi trošak i Uredi putovanje („Natrag“) prema drugim stranicama („Moji troškovi“, „Putovanja“, „Više“). Na mobitelu Admin ima „Natrag“, a Kategorije „Više“.
   - Što promijeniti: uvijek ime mjesta na koje se ide.
   - Trud: mali.
9. **Jednak prikaz iznosa.**
   - Gdje: putovanje („plaćeno 0,00 od 114 €“, S5) i Pregled (cijeli euri) prema popisima (s centima).
   - Što promijeniti: unutar jedne rečenice isti oblik iznosa.
   - Trud: mali.
10. **Tekst u izborniku mjeseca i „ti“ u Tko ide.**
    - Gdje: S4 i S1.
    - Što promijeniti: kraći tekst u izborniku i razmak, npr. „ti · napravio/la putovanje“.
    - Trud: mali.

## Navigacija: kamo te aplikacija vrati (prijedlozi, ništa nije mijenjano)

Isprobano skriptom `tests/e2e/navigation.py` (mobitel i laptop, rezultati u `out/navigation.json`) i ručnim provjerama.

**Što već radi dobro:**
- Plan → stavka → trošak iz stavke → Spremi vraća na Plan.
- Plan → Uredi putovanje → Spremi ili Natrag vraća na Plan, ne na Troškove.
- Putovanje → novi trošak → Spremi vraća na putovanje.
- Pregled → + → Trošak → Spremi vraća na Pregled.
- Uredi trošak → Spremi → tipka natrag preglednika preskače formu.
- Na Troškovima nakon uređivanja ostaju filter („Samo moji“) i pretraga.
- U Planu nakon dodavanja stavke ostaje odabrani dan.

**Što smeta, poredano po tome koliko često se događa:**

1. **Nakon spremanja popis skoči na vrh.**
   - Gdje: Troškovi (mobitel) i vjerojatno Plan i Putovanja.
   - Što se događa: student se pomakne do troška, otvori ga, uredi i spremi. Vrati se na Troškove s istim filtrom, ali na vrhu popisa (u testu s 1145 px na 0).
   - Prijedlog: pri povratku vratiti mjesto u popisu (zapamtiti `scrollY` uz adresu u NavHistory) i kratko označiti uređeni redak.
   - Trud: srednji.
2. **„+ nova“ kategorija usred upisivanja troška briše upisano.**
   - Što se događa: u Novom trošku upišeš naziv i iznos, dodirneš „+ nova“ kategoriju, odeš na Kategorije, a kad se vratiš, forma je prazna.
   - Prijedlog: novu kategoriju napraviti u maloj kartici iznad forme, bez odlaska sa stranice, i odmah je odabrati. Ili barem zapamtiti upisano (sessionStorage) i nakon izrade kategorije vratiti na formu s njom odabranom.
   - Trud: srednji.
3. **„U koš“ nema potvrde ni poništenja.**
   - Gdje: kartica troška.
   - Što se događa: kartica se samo zatvori, a trošak nestane iz popisa. Ako je dodir bio slučajan, student ne zna da je trošak u Košu ni kako ga vratiti.
   - Prijedlog: kratka poruka dolje „Trošak je u Košu · Vrati“, kao poruka „premješteno“ u Planu.
   - Trud: mali.
4. **Linkovi za natrag imaju različita imena.**
   - Što se događa: na nekim ekranima piše „Natrag“ (Uredi trošak, Uredi putovanje, Admin), na drugima ime mjesta („Moji troškovi“, „Putovanja“, „Više“, „Moj plan“). Na mobitelu Kategorije imaju „Više“, a Admin „Natrag“.
   - Prijedlog: uvijek ime mjesta kamo vodi („‹ Sevilla“, „‹ Najam sobe“), da je jasno gdje ćeš završiti.
   - Trud: mali.
5. **Novo putovanje odmah otvara „Gdje je putovanje?“.**
   - Što se događa: tek napravljeno putovanje odmah traži mjesto. Ako ništa nije nađeno („Ništa nije pronađeno“), gumb „Spremi mjesto“ je i dalje aktivan, a nije jasno što sprema.
   - Prijedlog: „Spremi mjesto“ aktivan tek kad je mjesto odabrano, a „Bez lokacije“ preimenovati u „Preskoči“.
   - Trud: mali.
6. **Nakon spremanja nema potvrde.**
   - Gdje: trošak.
   - Što se događa: forma se zatvori i vrati na popis bez ikakve poruke, pa nije odmah jasno je li spremljeno i gdje je trošak.
   - Prijedlog: kratka poruka „Spremljeno · Najam sobe“ i označen redak.
   - Trud: mali.

Nisam isprobao: povratak na otvoreni mjesec Pregleda nakon dodavanja troška iz njega, i povratke s Kategorija, Koša i Admina nakon spremanja.

## Što nije provjereno i zašto

- **Prijava Google računom i `/auth/callback`:** Google prijavu ne smijem automatizirati, a testni Google račun nije postavljen. Testna prijava prolazi istim `claim_invitation` kao Google prijava.
- **Ovlasti na produkciji (K2):** trebalo bi čitati produkcijsku bazu, a to traži tvoje odobrenje.
- **Pravi iPhone i Safari:** testovi idu u Chromeu (Playwright, `channel="chrome"`). Mobilni prikaz je oponašan (390 × 844, dodir, način aplikacije na početnom zaslonu). WebKit nije dostupan na ovom računalu.
- **Izvoz u PDF i Excel, Pozovi, Ukloni, Odjava:** nisu kliknuti jer preuzimaju datoteke, šalju ili brišu pristup. Sama stranica Izvoz je snimljena.
- **Zajednički trošak s podjelom u pregledniku, sudionici putovanja, odabir mjesta putovanja u pitanju, brisanje stavke plana iz ⋯, Koš (vraćanje i trajno brisanje), Kategorije (nova, brisanje), Postavke (ime, jezik, tema) i Admin (boravak, kategorije):** nisu ispitani u pregledniku zbog opsega. Pravila u bazi za većinu toga pokrivaju pgTAP testovi, koji lokalno prolaze osim K2.
- **Geokodiranje (Nominatim, Photon):** zove se s poslužitelja, pa se u testu ne može zamijeniti lažnim bez promjene koda aplikacije. Tok s kartom koristi naziv koji karta već zna, a pretraga mjesta nije testirana. Karta (OpenFreeMap) je u testovima stvarna, a za slučaj „karta se ne učita“ blokirana.
- **Pristupačnost:** provjereno je samo da gumbi i kartice imaju nazive, jer se testovi na njih oslanjaju. Kontrast boja i rad samo tipkovnicom nisu sustavno mjereni.
- **Brzina na pravom mobitelu i na Vercelu:** vremena (1,6–2,9 s s puno podataka) izmjerena su na lokalnom dev serveru, koji je sporiji od produkcije.
