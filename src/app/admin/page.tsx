import { Suspense } from "react";
import { BACK_HOME, Topbar } from "@/components/Topbar";
import { requireAdmin } from "@/lib/auth";
import { listBuiltInCategories, type BuiltInCategory } from "@/lib/categories";
import { listInvitations, listStays, type ErasmusStay } from "@/lib/stays";
import { formatDate, monthName, stayMonths } from "@/plan";
import {
  addBuiltInCategory,
  addStudentToStay,
  createStay,
  deleteBuiltInCategory,
  deleteStay,
  inviteEmail,
  removeInvitation,
  removeStudentFromStay,
  renameBuiltInCategory,
  updateStay,
} from "./actions";
import styles from "./admin.module.css";

export const metadata = { title: "Admin · Erasmus planer" };

const ERRORS: Record<string, string> = {
  email: "To ne izgleda kao e-mail adresa.",
  "vec-pozvan": "Taj e-mail je već pozvan.",
  sebe: "Ne možeš ukloniti vlastiti e-mail.",
  boravak: "Upiši grad, datum dolaska i datum odlaska.",
  datumi: "Datum odlaska ne može biti prije datuma dolaska.",
  potvrda: "Označi potvrdu da želiš obrisati boravak.",
  kategorija: "Upiši naziv kategorije.",
  "kategorija-u-upotrebi":
    "Ta kategorija još ima troškova pa se ne može obrisati. Brisanje s Košem stiže uskoro.",
  spremanje: "Spremanje nije uspjelo. Pokušaj ponovno.",
};

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam…</p>}>
        <Admin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Admin({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const admin = await requireAdmin();
  const [{ greska }, { invitations, students }, stays, builtIn] = await Promise.all([
    searchParams,
    listInvitations(),
    listStays(),
    listBuiltInCategories(),
  ]);
  const error = typeof greska === "string" ? ERRORS[greska] : undefined;

  return (
    <>
      <Topbar student={admin} back={BACK_HOME} />
      <h1 className={`title ${styles.heading}`}>Admin</h1>
      {error && <p className={styles.error} role="alert">{error}</p>}

      <section className={styles.section}>
        <h2>Pozvani studenti</h2>
        <p className={styles.hint}>
          Samo ovi e-mailovi mogu ući u aplikaciju. Ako ukloniš e-mail, ta osoba odmah gubi pristup.
        </p>
        <ul className={styles.list}>
          {invitations.map((i) => (
            <li key={i.email}>
              <span className={styles.email}>
                {i.email}
                <small>
                  {i.isAdmin ? "admin · " : ""}
                  {i.signedIn ? "prijavljen/a" : "još se nije prijavio/la"}
                </small>
              </span>
              {i.email !== admin.email && (
                <form action={removeInvitation}>
                  <input type="hidden" name="email" value={i.email} />
                  <button type="submit" className={styles.remove} aria-label={`Ukloni ${i.email}`}>
                    Ukloni
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
        <form action={inviteEmail} className={styles.inline}>
          <input type="email" name="email" placeholder="ime@gmail.com" required aria-label="E-mail" />
          <button type="submit" className="btn">Pozovi</button>
        </form>
      </section>

      <section className={styles.section}>
        <h2>Erasmus boravci</h2>
        {stays.map((stay) => (
          <StayCard key={stay.id} stay={stay} students={students} />
        ))}

        <details className={styles.card}>
          <summary className={styles.newStay}>+ Novi Erasmus boravak</summary>
          <StayForm action={createStay} submitLabel="Napravi boravak" />
        </details>
      </section>

      <section className={styles.section}>
        <h2>Ugrađene kategorije</h2>
        <p className={styles.hint}>Vide ih svi studenti. „Ostalo” se ne može obrisati ni preimenovati.</p>
        <BuiltInList title="Za boravak" categories={builtIn.filter((c) => c.scope === "stay")} />
        <BuiltInList title="Za putovanja" categories={builtIn.filter((c) => c.scope === "trip")} />
        <form action={addBuiltInCategory} className={styles.inline}>
          <input name="name" placeholder="Nova kategorija" aria-label="Naziv" required />
          <select name="scope" aria-label="Za" className={styles.scope}>
            <option value="stay">boravak</option>
            <option value="trip">putovanja</option>
          </select>
          <button type="submit" className="btn">Dodaj</button>
        </form>
      </section>
    </>
  );
}

function BuiltInList({ title, categories }: { title: string; categories: BuiltInCategory[] }) {
  return (
    <>
      <h3 className={styles.listTitle}>{title}</h3>
      <ul className={styles.list}>
        {categories.map((c) => (
          <li key={c.id}>
            {c.isProtected ? (
              <span className={styles.email}>
                {c.name}
                <small>zaštićena</small>
              </span>
            ) : (
              <details className={styles.categoryEdit}>
                <summary>{c.name}</summary>
                <div className={styles.categoryForms}>
                  <form action={renameBuiltInCategory} className={styles.inline}>
                    <input type="hidden" name="categoryId" value={c.id} />
                    <input name="name" defaultValue={c.name} aria-label="Novi naziv" required />
                    <button type="submit" className="btn">Preimenuj</button>
                  </form>
                  <form action={deleteBuiltInCategory}>
                    <input type="hidden" name="categoryId" value={c.id} />
                    <button type="submit" className={styles.remove}>Obriši kategoriju</button>
                  </form>
                </div>
              </details>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function StayCard({ stay, students }: { stay: ErasmusStay; students: { id: string; email: string }[] }) {
  const months = stayMonths(stay.arrivesOn, stay.departsOn);
  const notInStay = students.filter((s) => !stay.students.some((m) => m.id === s.id));

  return (
    <article className={styles.card}>
      <h3>{stay.city}</h3>
      <p className={styles.hint}>
        {formatDate(stay.arrivesOn)} – {formatDate(stay.departsOn)} · {months.length}{" "}
        {months.length === 1 ? "mjesec" : months.length < 5 ? "mjeseca" : "mjeseci"} (
        {months.map(monthName).join(", ")})
      </p>

      <details>
        <summary className={styles.edit}>Uredi</summary>
        <StayForm action={updateStay} stay={stay} submitLabel="Spremi" />
        <form action={deleteStay} className={styles.deleteStay}>
          <input type="hidden" name="stayId" value={stay.id} />
          <label>
            <input type="checkbox" name="confirm" required />
            <span>
              Obriši ovaj boravak zajedno sa svim troškovima u njemu. Ovo se ne može vratiti.
            </span>
          </label>
          <button type="submit" className={styles.danger}>
            Obriši boravak
          </button>
        </form>
      </details>

      <h4>Studenti</h4>
      {stay.students.length === 0 && <p className={styles.hint}>Još nema studenata.</p>}
      <ul className={styles.list}>
        {stay.students.map((s) => (
          <li key={s.id}>
            <span className={styles.email}>{s.email}</span>
            <form action={removeStudentFromStay}>
              <input type="hidden" name="stayId" value={stay.id} />
              <input type="hidden" name="studentId" value={s.id} />
              <button type="submit" className={styles.remove} aria-label={`Makni ${s.email}`}>
                Makni
              </button>
            </form>
          </li>
        ))}
      </ul>
      {notInStay.length > 0 ? (
        <form action={addStudentToStay} className={styles.inline}>
          <input type="hidden" name="stayId" value={stay.id} />
          <select name="studentId" aria-label="Student" required>
            {notInStay.map((s) => (
              <option key={s.id} value={s.id}>{s.email}</option>
            ))}
          </select>
          <button type="submit" className="btn">Dodaj</button>
        </form>
      ) : (
        <p className={styles.hint}>
          Pozvani student se mora jednom prijaviti prije nego ga možeš dodati.
        </p>
      )}
    </article>
  );
}

function StayForm({
  action,
  stay,
  submitLabel,
}: {
  action: (form: FormData) => Promise<void>;
  stay?: ErasmusStay;
  submitLabel: string;
}) {
  return (
    <form action={action} className={styles.stayForm}>
      {stay && <input type="hidden" name="stayId" value={stay.id} />}
      <label>
        Grad
        <input name="city" defaultValue={stay?.city ?? "Valencia"} required />
      </label>
      <div className={styles.dates}>
        <label>
          Dolazak
          <input type="date" name="arrivesOn" defaultValue={stay?.arrivesOn} required />
        </label>
        <label>
          Odlazak
          <input type="date" name="departsOn" defaultValue={stay?.departsOn} required />
        </label>
      </div>
      <button type="submit" className="btn">{submitLabel}</button>
    </form>
  );
}
