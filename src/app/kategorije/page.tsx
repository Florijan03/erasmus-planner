import { Suspense } from "react";
import { Topbar } from "@/components/Topbar";
import { getCurrentStudent, type Student } from "@/lib/auth";
import { listCategories, type CategoryWithOwner } from "@/lib/categories";
import { getMyStay } from "@/lib/stays";
import { canDeleteCategory, canRenameCategory } from "@/plan";
import { createCategory, deleteCategory, renameCategory, updateSharing } from "./actions";
import styles from "./categories.module.css";

export const metadata = { title: "Kategorije · Erasmus planer" };

const ERRORS: Record<string, string> = {
  naziv: "Upiši naziv kategorije.",
  dijeljenje: "Dijeljenje nije uspjelo. Možeš dijeliti samo sa studentima iz svog boravka.",
  spremanje: "Spremanje nije uspjelo. Pokušaj ponovno.",
  brisanje: "Brisanje nije uspjelo. Pokušaj ponovno.",
};

export default function CategoriesPage({ searchParams }: PageProps<"/kategorije">) {
  return (
    <main className="page">
      <Suspense fallback={<p className="skeleton">Učitavam kategorije…</p>}>
        <Categories searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

type Fellow = { id: string; email: string };

async function Categories({ searchParams }: Pick<PageProps<"/kategorije">, "searchParams">) {
  const student = await getCurrentStudent();
  const [{ greska, obavijest }, categories, stay] = await Promise.all([
    searchParams,
    listCategories(student.id),
    getMyStay(student.id),
  ]);
  const error = typeof greska === "string" ? ERRORS[greska] : undefined;
  const fellows = (stay?.students ?? []).filter((s) => s.id !== student.id);

  const builtIn = categories.filter((c) => c.kind === "built-in");
  const mine = categories.filter((c) => c.kind !== "built-in" && c.ownerId === student.id);
  const sharedWithMe = categories.filter((c) => c.kind === "shared" && c.ownerId !== student.id);

  return (
    <>
      <Topbar student={student} back />
      <h1 className="title page-title">Kategorije</h1>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {obavijest === "u-kosu" && (
        <p className={styles.notice} role="status">
          Kategorija i njezini troškovi su u Košu. Odande ih možeš vratiti.
        </p>
      )}

      <section className={styles.section}>
        <h2>Moje kategorije</h2>
        <p className={styles.hint}>
          Osobnu kategoriju vidiš samo ti. Zajedničku vide i studenti s kojima je podijeliš.
        </p>
        {mine.length === 0 && <p className={styles.hint}>Još nemaš svojih kategorija.</p>}
        <ul className={styles.list}>
          {mine.map((category) => (
            <MyCategory key={category.id} category={category} student={student} fellows={fellows} />
          ))}
        </ul>

        <details className={styles.new}>
          <summary>+ Nova kategorija</summary>
          <form action={createCategory} className={styles.form}>
            <input name="name" placeholder="npr. Teretana" aria-label="Naziv" required autoComplete="off" />
            {fellows.length > 0 && (
              <fieldset className={styles.share}>
                <legend>Podijeli s (nije obavezno)</legend>
                {fellows.map((f) => (
                  <label key={f.id}>
                    <input type="checkbox" name="participantIds" value={f.id} />
                    <span>{f.email}</span>
                  </label>
                ))}
              </fieldset>
            )}
            <button type="submit" className="btn">
              Napravi kategoriju
            </button>
          </form>
        </details>
      </section>

      {sharedWithMe.length > 0 && (
        <section className={styles.section}>
          <h2>Podijeljene sa mnom</h2>
          <ul className={styles.list}>
            {sharedWithMe.map((c) => (
              <li key={c.id} className={styles.item}>
                <span className={styles.name}>
                  {c.name}
                  <small>od {c.ownerEmail ?? "drugog studenta"}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.section}>
        <h2>Ugrađene</h2>
        <p className={styles.hint}>
          Vide ih svi studenti
          {student.isAdmin ? "; mijenjaš ih na admin stranici." : ", a uređuje ih administrator."}
        </p>
        <div className={styles.chips}>
          {builtIn.map((c) => (
            <span key={c.id}>{c.name}</span>
          ))}
        </div>
      </section>
    </>
  );
}

function MyCategory({
  category,
  student,
  fellows,
}: {
  category: CategoryWithOwner;
  student: Student;
  fellows: Fellow[];
}) {
  const sharedWith = fellows.filter((f) => category.participantIds.includes(f.id));
  const label =
    category.kind === "shared"
      ? `zajednička · s ${sharedWith.map((f) => f.email).join(", ") || "nikim iz boravka"}`
      : "osobna";

  return (
    <li className={styles.item}>
      <details>
        <summary>
          <span className={styles.name}>
            {category.name}
            <small>{label}</small>
          </span>
          <span className={styles.edit}>Uredi</span>
        </summary>
        {canRenameCategory(category, student) && (
          <form action={renameCategory} className={styles.inline}>
            <input type="hidden" name="categoryId" value={category.id} />
            <input name="name" defaultValue={category.name} aria-label="Novi naziv" required />
            <button type="submit" className="btn">
              Preimenuj
            </button>
          </form>
        )}
        {fellows.length > 0 && (
          <form action={updateSharing} className={styles.form}>
            <input type="hidden" name="categoryId" value={category.id} />
            <fieldset className={styles.share}>
              <legend>Podijeli s (bez kvačice ostaje osobna)</legend>
              {fellows.map((f) => (
                <label key={f.id}>
                  <input
                    type="checkbox"
                    name="participantIds"
                    value={f.id}
                    defaultChecked={category.participantIds.includes(f.id)}
                  />
                  <span>{f.email}</span>
                </label>
              ))}
            </fieldset>
            <button type="submit" className="btn">
              Spremi dijeljenje
            </button>
          </form>
        )}
        {canDeleteCategory(category, student) && (
          <form action={deleteCategory} className={styles.deleteForm}>
            <input type="hidden" name="categoryId" value={category.id} />
            <span>Kategorija i svi troškovi u njoj idu u Koš{category.kind === "shared" ? ", i troškovi drugih sudionika" : ""}.</span>
            <button type="submit" className={styles.danger}>
              Obriši kategoriju
            </button>
          </form>
        )}
      </details>
    </li>
  );
}
