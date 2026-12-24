import { BACK_HOME, Topbar } from "@/components/Topbar";
import type { Student } from "@/lib/auth";
import type { CategoryWithOwner } from "@/lib/categories";
import type { ErasmusStay } from "@/lib/stays";
import { canDeleteCategory, canRenameCategory } from "@/plan";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { createCategory, deleteCategory, renameCategory, updateSharing } from "./actions";
import styles from "./categories.module.css";

type Fellow = { id: string; name: string };

// My own Categories, those shared with me, and the Built-in ones.
export function CategoriesScreen({
  student,
  categories,
  stay,
  greska,
  obavijest,
}: {
  student: Student;
  categories: CategoryWithOwner[];
  stay: ErasmusStay | null;
  greska?: string;
  obavijest?: string;
}) {
  const t = dictionary(student.language);
  const c = t.categories;
  const error = greska ? c.errors[greska] : undefined;
  const fellows = (stay?.students ?? []).filter((s) => s.id !== student.id);

  const builtIn = categories.filter((cat) => cat.kind === "built-in");
  const mine = categories.filter((cat) => cat.kind !== "built-in" && cat.ownerId === student.id);
  const sharedWithMe = categories.filter((cat) => cat.kind === "shared" && cat.ownerId !== student.id);

  return (
    <I18nProvider lang={student.language}>
      <Topbar student={student} back={BACK_HOME} />
      <h1 className="title page-title">{c.title}</h1>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {obavijest === "u-kosu" && (
        <p className={styles.notice} role="status">
          {c.inBin}
        </p>
      )}

      <section className={styles.section}>
        <h2>{c.mine}</h2>
        <p className={styles.hint}>
          {c.mineHint}
        </p>
        {mine.length === 0 && <p className={styles.hint}>{c.noneMine}</p>}
        <ul className={styles.list}>
          {mine.map((category) => (
            <MyCategory key={category.id} category={category} student={student} fellows={fellows} />
          ))}
        </ul>

        <details className={styles.new}>
          <summary>{c.new}</summary>
          <form action={createCategory} className={styles.form}>
            <input name="name" placeholder={c.namePlaceholder} aria-label={c.name} required autoComplete="off" />
            {fellows.length > 0 && (
              <fieldset className={styles.share}>
                <legend>{c.shareWithOptional}</legend>
                {fellows.map((f) => (
                  <label key={f.id}>
                    <input type="checkbox" name="participantIds" value={f.id} />
                    <span>{f.name}</span>
                  </label>
                ))}
              </fieldset>
            )}
            <button type="submit" className="btn">
              {c.create}
            </button>
          </form>
        </details>
      </section>

      {sharedWithMe.length > 0 && (
        <section className={styles.section}>
          <h2>{c.sharedWithMe}</h2>
          <ul className={styles.list}>
            {sharedWithMe.map((cat) => (
              <li key={cat.id} className={styles.item}>
                <span className={styles.name}>
                  {cat.name}
                  <small>{t.categories.from(cat.ownerName ?? t.categories.otherStudent)}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={styles.section}>
        <h2>{c.builtIn}</h2>
        <p className={styles.hint}>
          {student.isAdmin ? c.builtInHintAdmin : c.builtInHint}
        </p>
        <p className={styles.builtIn}>{builtIn.map((cat) => cat.name).join(" · ")}</p>
      </section>
    </I18nProvider>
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
  const c = dictionary(student.language).categories;
  const sharedWith = fellows.filter((f) => category.participantIds.includes(f.id));
  const label =
    category.kind === "shared" ? c.shared(sharedWith.map((f) => f.name).join(", ") || c.nobody) : c.personal;

  return (
    <li className={styles.item}>
      <details>
        <summary>
          <span className={styles.name}>
            {category.name}
            <small>{label}</small>
          </span>
          <span className={styles.edit}>{c.edit}</span>
        </summary>
        {canRenameCategory(category, student) && (
          <form action={renameCategory} className={styles.inline}>
            <input type="hidden" name="categoryId" value={category.id} />
            <input name="name" defaultValue={category.name} aria-label={c.newName} required />
            <button type="submit" className="btn">
              {c.rename}
            </button>
          </form>
        )}
        {fellows.length > 0 && (
          <form action={updateSharing} className={styles.form}>
            <input type="hidden" name="categoryId" value={category.id} />
            <fieldset className={styles.share}>
              <legend>{c.shareWith}</legend>
              {fellows.map((f) => (
                <label key={f.id}>
                  <input
                    type="checkbox"
                    name="participantIds"
                    value={f.id}
                    defaultChecked={category.participantIds.includes(f.id)}
                  />
                  <span>{f.name}</span>
                </label>
              ))}
            </fieldset>
            <button type="submit" className="btn">
              {c.saveSharing}
            </button>
          </form>
        )}
        {canDeleteCategory(category, student) && (
          <form action={deleteCategory} className={styles.deleteForm}>
            <input type="hidden" name="categoryId" value={category.id} />
            <span>{c.deleteHint(category.kind === "shared")}</span>
            <button type="submit" className={styles.danger}>
              {c.delete}
            </button>
          </form>
        )}
      </details>
    </li>
  );
}
