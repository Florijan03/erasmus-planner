import { studentName } from "@/components/names";
import { BACK_HOME, Topbar } from "@/components/Topbar";
import { ThemeChoice } from "@/components/ThemeChoice";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import type { Student } from "@/lib/auth";
import { saveLanguage, saveName } from "./actions";
import styles from "./settings.module.css";

// The languages by their own names, so each is recognisable in either.
const LANGUAGE_NAMES = [
  ["hr", "Hrvatski"],
  ["en", "English"],
] as const;

// Settings: the Student's profile, language and the look of the app.
export function SettingsScreen({
  student,
  greska,
  spremljeno,
}: {
  student: Student;
  greska?: string;
  spremljeno?: string;
}) {
  const t = dictionary(student.language);
  const s = t.settings;
  const error = greska ? s.errors[greska] : undefined;

  return (
    <I18nProvider lang={student.language}>
      <Topbar student={student} back={BACK_HOME} />
      <h1 className="title page-title">{s.title}</h1>

      <section className={styles.section}>
        <h2>{s.profile}</h2>
        <form action={saveName} className={styles.profile}>
          <label className={styles.field}>
            <span>{s.name}</span>
            <input
              name="name"
              defaultValue={student.chosenName ?? ""}
              placeholder={studentName(student.email)}
              maxLength={40}
              autoComplete="nickname"
            />
            <small>{s.nameHint(studentName(student.email))}</small>
          </label>
          <div className={styles.field}>
            <span>{s.email}</span>
            <p className={styles.email}>{student.email}</p>
            <small>{s.emailHint}</small>
          </div>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {spremljeno === "ime" && !error && (
            <p className={styles.saved} role="status">
              {s.nameSaved}
            </p>
          )}
          <button type="submit" className="btn">
            {t.save}
          </button>
        </form>
      </section>

      <section className={styles.section}>
        <h2>{s.language}</h2>
        <p className={styles.hint}>{s.languageHint}</p>
        <div className={styles.languages} role="radiogroup" aria-label={s.language}>
          {LANGUAGE_NAMES.map(([value, name]) => (
            <form key={value} action={saveLanguage}>
              <input type="hidden" name="language" value={value} />
              <button type="submit" role="radio" aria-checked={student.language === value} lang={value}>
                {name}
              </button>
            </form>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2>{t.theme.label}</h2>
        <p className={styles.hint}>{s.themeHint}</p>
        <ThemeChoice />
      </section>
    </I18nProvider>
  );
}
