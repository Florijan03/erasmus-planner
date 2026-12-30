import { CategoryIcon } from "@/components/CategoryIcon";
import { BACK_MORE, Topbar } from "@/components/Topbar";
import { dictionary, type Dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import { ConfirmButton } from "@/components/ConfirmButton";
import { restore } from "../kos/actions";
import type { Student } from "@/lib/auth";
import type { CategoryWithOwner } from "@/lib/categories";
import type { ErasmusStay } from "@/lib/stays";
import { canDeleteCategory, canRenameCategory, formatMoney } from "@/plan";
import { createCategory, deleteCategory, renameCategory, updateSharing } from "./actions";
import styles from "./categories.module.css";

type Fellow = { id: string; name: string };
export type CategoryUsage = Record<string, { count: number; total: number }>;

// Categories as grouped rows, like Settings: each shows its icon and what it
// holds, and opens in place to rename, share or delete it. Built-in ones fold
// into one row.
export function CategoriesScreen({
  student,
  categories,
  stay,
  usage,
  greska,
  obavijest,
  binnedId,
}: {
  student: Student;
  categories: CategoryWithOwner[];
  stay: ErasmusStay | null;
  usage: CategoryUsage;
  greska?: string;
  obavijest?: string;
  binnedId?: string; // the Category just sent to the Bin, to bring it back
}) {
  const lang = student.language;
  const t = dictionary(lang);
  const c = t.categories;
  const error = greska ? c.errors[greska] : undefined;
  const fellows = (stay?.students ?? []).filter((s) => s.id !== student.id);
  const used = (id: string) => {
    const u = usage[id] ?? { count: 0, total: 0 };
    return c.usage(u.count, formatMoney(u.total, lang));
  };

  const builtIn = categories.filter((cat) => cat.kind === "built-in");
  const mine = categories.filter((cat) => cat.kind !== "built-in" && cat.ownerId === student.id);
  const sharedWithMe = categories.filter((cat) => cat.kind === "shared" && cat.ownerId !== student.id);

  return (
    <I18nProvider lang={lang}>
      <Topbar student={student} back={BACK_MORE} />
      <h1 className="title page-title">{c.title}</h1>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {obavijest === "vraceno" && (
        <p className={styles.notice} role="status">
          {c.restored}
        </p>
      )}
      {obavijest === "u-kosu" && (
        <form action={restore} className={styles.notice} role="status">
          <span>{c.inBin}</span>
          {binnedId && (
            <>
              <input type="hidden" name="kind" value="category" />
              <input type="hidden" name="id" value={binnedId} />
              <input type="hidden" name="back" value="/kategorije" />
              <button type="submit" className="text-action">
                {t.toast.undo}
              </button>
            </>
          )}
        </form>
      )}

      <h2 className={styles.group}>{c.groupMine}</h2>
      <div className={styles.rows}>
        {mine.map((category) => (
          <MyCategory
            key={category.id}
            category={category}
            student={student}
            fellows={fellows}
            usage={used(category.id)}
            t={t}
          />
        ))}
        <details className={styles.row} open={!!error && mine.length === 0}>
          <summary>
            <span className={`${styles.icon} ${styles.add}`} aria-hidden>
              +
            </span>
            <span className={`${styles.text} ${styles.addText}`}>{c.newShort}</span>
          </summary>
          <form action={createCategory} className={styles.editor}>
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
      </div>
      <p className={styles.note}>{c.mineHint}</p>

      {sharedWithMe.length > 0 && (
        <>
          <h2 className={styles.group}>{c.sharedWithMe}</h2>
          <div className={styles.rows}>
            {sharedWithMe.map((cat) => (
              <div key={cat.id} className={`${styles.row} ${styles.fixed}`}>
                <CategoryTile name={cat.name} builtIn={false} />
                <span className={styles.text}>
                  {cat.name}
                  <small>
                    {c.from(cat.ownerName ?? c.otherStudent)} · {used(cat.id)}
                  </small>
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className={styles.group}>{c.builtIn}</h2>
      <div className={styles.rows}>
        <details className={styles.row}>
          <summary>
            <span className={`${styles.icon} ${styles.count}`} aria-hidden>
              {builtIn.length}
            </span>
            <span className={styles.text}>
              {c.builtInCount(builtIn.length)}
              <small>{builtIn.map((cat) => cat.name).join(", ")}</small>
            </span>
            <span className={styles.chevron} aria-hidden />
          </summary>
          <div className={styles.inner}>
            {builtIn.map((cat) => (
              <div key={cat.id} className={styles.innerRow}>
                <CategoryTile name={cat.name} builtIn />
                <span className={styles.text}>
                  {cat.name}
                  <small>{used(cat.id)}</small>
                </span>
              </div>
            ))}
          </div>
        </details>
      </div>
      <p className={styles.note}>{student.isAdmin ? c.builtInHintAdmin : c.builtInHint}</p>
    </I18nProvider>
  );
}

function CategoryTile({ name, builtIn }: { name: string; builtIn: boolean }) {
  return (
    <span className={builtIn ? styles.icon : `${styles.icon} ${styles.own}`} aria-hidden>
      <CategoryIcon name={name} builtIn={builtIn} />
    </span>
  );
}

function MyCategory({
  category,
  student,
  fellows,
  usage,
  t,
}: {
  category: CategoryWithOwner;
  student: Student;
  fellows: Fellow[];
  usage: string;
  t: Dictionary;
}) {
  const c = t.categories;
  const sharedWith = fellows.filter((f) => category.participantIds.includes(f.id));
  const shared = category.kind === "shared";
  const who = shared ? c.sharedWith(sharedWith.map((f) => f.name).join(", ") || c.nobody) : c.personal;

  return (
    <details className={styles.row}>
      <summary>
        <CategoryTile name={category.name} builtIn={false} />
        <span className={styles.text}>
          {category.name}
          <small>
            {who} · {usage}
          </small>
        </span>
        {shared && <span className={styles.badge}>{c.sharedBadge}</span>}
        <span className={styles.chevron} aria-hidden />
      </summary>
      <div className={styles.editor}>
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
            <ConfirmButton label={c.delete} note={`${c.deleteHint(shared)} ${c.deleteWhat(usage)}`} className={styles.danger} />
          </form>
        )}
      </div>
    </details>
  );
}
