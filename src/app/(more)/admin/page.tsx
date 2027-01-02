import Link from "next/link";
import { Suspense } from "react";
import { BACK_MORE, Topbar } from "@/components/Topbar";
import { requireAdmin } from "@/lib/auth";
import { listBuiltInCategories, type BuiltInCategory } from "@/lib/categories";
import { listInvitations, listStays, type ErasmusStay } from "@/lib/stays";
import { formatDate, monthName, stayMonths, type Language } from "@/plan";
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
import { dictionary, type Dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import styles from "./admin.module.css";
import { StayPlaceField } from "./StayPlaceField";

export const metadata = { title: "Admin · Erasmus planer" };

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">…</p>}>
        <Admin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const SECTIONS = ["ljudi", "boravak", "kategorije"] as const;
type Section = (typeof SECTIONS)[number];

// One area at a time, chosen with a switch at the top: the people invited,
// the Erasmus Stays, and the Built-in Categories.
async function Admin({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const admin = await requireAdmin();
  const [{ greska, dio }, { invitations, students }, stays, builtIn] = await Promise.all([
    searchParams,
    listInvitations(),
    listStays(),
    listBuiltInCategories(),
  ]);
  const t = dictionary(admin.language);
  const a = t.admin;
  const error = typeof greska === "string" ? a.errors[greska] : undefined;
  const section: Section = SECTIONS.find((s) => s === dio) ?? "ljudi";
  const labels: Record<Section, string> = { ljudi: a.people, boravak: a.stay, kategorije: a.categories };

  return (
    <I18nProvider lang={admin.language}>
      <Topbar student={admin} back={BACK_MORE} />
      <h1 className={`title ${styles.heading}`}>{a.title}</h1>

      <nav className={styles.switch} aria-label={a.sections}>
        {SECTIONS.map((s) => (
          <Link
            key={s}
            href={s === "ljudi" ? "/admin" : `/admin?dio=${s}`}
            aria-current={s === section ? "page" : undefined}
            replace
          >
            {labels[s]}
          </Link>
        ))}
      </nav>

      {error && <p className={styles.error} role="alert">{error}</p>}

      {section === "ljudi" && (
        <section className={styles.section}>
          <div className={styles.rows}>
            {invitations.map((i) => (
              <div key={i.email} className={styles.person}>
                <span className={i.signedIn ? styles.avatar : `${styles.avatar} ${styles.waiting}`} aria-hidden>
                  {i.email[0]?.toUpperCase()}
                </span>
                <span className={styles.email}>
                  {i.email}
                  <small>
                    {i.isAdmin ? a.adminTag : ""}
                    {i.signedIn ? a.signedIn : a.notSignedIn}
                  </small>
                </span>
                {i.email !== admin.email ? (
                  <form action={removeInvitation}>
                    <input type="hidden" name="email" value={i.email} />
                    <button type="submit" className={styles.remove} aria-label={a.removeWho(i.email)}>
                      {a.remove}
                    </button>
                  </form>
                ) : null}
              </div>
            ))}
          </div>
          <form action={inviteEmail} className={`${styles.inline} ${styles.invite}`}>
            <input type="email" name="email" placeholder={a.emailPlaceholder} required aria-label={a.email} />
            <button type="submit" className="btn">{a.invite}</button>
          </form>
          <p className={styles.hint}>{a.invitedHint}</p>
        </section>
      )}

      {section === "boravak" && (
        <section className={styles.section}>
          {stays.map((stay) => (
            <StayCard key={stay.id} stay={stay} stays={stays} students={students} lang={admin.language} />
          ))}
          <details className={styles.card}>
            <summary className={styles.newStay}>{a.newStay}</summary>
            <StayForm action={createStay} submitLabel={a.createStay} t={t} />
          </details>
        </section>
      )}

      {section === "kategorije" && (
        <section className={styles.section}>
          <p className={styles.hint}>{a.builtInHint}</p>
          <BuiltInList title={a.forStay} categories={builtIn.filter((c) => c.scope === "stay")} t={t} />
          <BuiltInList title={a.forTrips} categories={builtIn.filter((c) => c.scope === "trip")} t={t} />
          <form action={addBuiltInCategory} className={`${styles.inline} ${styles.invite}`}>
            <input name="name" placeholder={a.newCategory} aria-label={a.name} required />
            <select name="scope" aria-label={a.scope} className={styles.scope}>
              <option value="stay">{a.scopeStay}</option>
              <option value="trip">{a.scopeTrips}</option>
            </select>
            <button type="submit" className="btn">{a.add}</button>
          </form>
        </section>
      )}
    </I18nProvider>
  );
}

function BuiltInList({ title, categories, t }: { title: string; categories: BuiltInCategory[]; t: Dictionary }) {
  const a = t.admin;
  return (
    <>
      <h3 className={styles.listTitle}>{title}</h3>
      <ul className={`${styles.list} ${styles.rows}`}>
        {categories.map((c) => (
          <li key={c.id}>
            {c.isProtected ? (
              <span className={styles.email}>
                {c.name}
                <small>{a.protected}</small>
              </span>
            ) : (
              <details className={styles.categoryEdit}>
                <summary data-edit={a.edit}>{c.name}</summary>
                <div className={styles.categoryForms}>
                  <form action={renameBuiltInCategory} className={styles.inline}>
                    <input type="hidden" name="categoryId" value={c.id} />
                    <input name="name" defaultValue={c.name} aria-label={a.newName} required />
                    <button type="submit" className="btn">{a.rename}</button>
                  </form>
                  <form action={deleteBuiltInCategory}>
                    <input type="hidden" name="categoryId" value={c.id} />
                    <button type="submit" className={styles.remove}>{a.deleteCategory}</button>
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

function StayCard({
  stay,
  stays,
  students,
  lang,
}: {
  stay: ErasmusStay;
  stays: ErasmusStay[];
  students: { id: string; email: string }[];
  lang: Language;
}) {
  const t = dictionary(lang);
  const a = t.admin;
  const months = stayMonths(stay.arrivesOn, stay.departsOn);
  const notInStay = students.filter((s) => !stay.students.some((m) => m.id === s.id));
  // A Student already in another stay is listed apart, with its city: added
  // here too, they would see whichever stay starts later (see getMyStay).
  const elsewhere = (id: string) => stays.find((other) => other.id !== stay.id && other.students.some((m) => m.id === id));
  const free = notInStay.filter((s) => !elsewhere(s.id));
  const taken = notInStay.filter((s) => elsewhere(s.id));

  return (
    <article className={styles.card}>
      <h3>{stay.city}</h3>
      <p className={styles.hint}>
        {formatDate(stay.arrivesOn, lang)} – {formatDate(stay.departsOn, lang)} · {t.overview.months(months.length)} (
        {months.map((m) => monthName(m, lang)).join(", ")})
      </p>

      <details>
        <summary className={styles.edit}>{a.edit}</summary>
        <StayForm action={updateStay} stay={stay} submitLabel={t.save} t={t} />
        <form action={deleteStay} className={styles.deleteStay}>
          <input type="hidden" name="stayId" value={stay.id} />
          <label>
            <input type="checkbox" name="confirm" required />
            <span>{a.deleteStayConfirm}</span>
          </label>
          <button type="submit" className={styles.danger}>
            {a.deleteStay}
          </button>
        </form>
      </details>

      <h4>{a.students}</h4>
      {stay.students.length === 0 && <p className={styles.hint}>{a.noStudents}</p>}
      <ul className={styles.list}>
        {stay.students.map((s) => (
          <li key={s.id}>
            <span className={styles.email}>{s.email}</span>
            <form action={removeStudentFromStay}>
              <input type="hidden" name="stayId" value={stay.id} />
              <input type="hidden" name="studentId" value={s.id} />
              <button type="submit" className={styles.remove} aria-label={a.takeOutWho(s.email)}>
                {a.takeOut}
              </button>
            </form>
          </li>
        ))}
      </ul>
      {notInStay.length > 0 ? (
        <form action={addStudentToStay} className={styles.inline}>
          <input type="hidden" name="stayId" value={stay.id} />
          {/* Nothing chosen to begin with, so a stray tap on Dodaj adds nobody. */}
          <select name="studentId" aria-label={a.student} required defaultValue="">
            <option value="" disabled>
              {a.chooseStudent}
            </option>
            {free.map((s) => (
              <option key={s.id} value={s.id}>{s.email}</option>
            ))}
            {taken.length > 0 && (
              <optgroup label={a.inOtherStay}>
                {taken.map((s) => (
                  <option key={s.id} value={s.id}>
                    {a.alreadyIn(s.email, elsewhere(s.id)!.city)}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <button type="submit" className="btn">{a.add}</button>
        </form>
      ) : (
        <p className={styles.hint}>{a.mustSignIn}</p>
      )}
    </article>
  );
}

function StayForm({
  action,
  stay,
  submitLabel,
  t,
}: {
  action: (form: FormData) => Promise<void>;
  stay?: ErasmusStay;
  submitLabel: string;
  t: Dictionary;
}) {
  const a = t.admin;
  return (
    <form action={action} className={styles.stayForm}>
      {stay && <input type="hidden" name="stayId" value={stay.id} />}
      {/* The city, looked up and confirmed, or marked by hand on the map. */}
      <StayPlaceField city={stay?.city} place={stay?.place ?? null} />
      <div className={styles.dates}>
        <label>
          {a.arrives}
          <input type="date" name="arrivesOn" defaultValue={stay?.arrivesOn} required />
        </label>
        <label>
          {a.departs}
          <input type="date" name="departsOn" defaultValue={stay?.departsOn} required />
        </label>
      </div>
      <button type="submit" className="btn">{submitLabel}</button>
    </form>
  );
}
