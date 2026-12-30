import { studentName } from "@/components/names";
import { SignOutButton } from "@/components/SignOutButton";
import { BACK_MORE, Topbar } from "@/components/Topbar";
import { ThemeChoice, ThemeName } from "@/components/ThemeChoice";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import type { Student } from "@/lib/auth";
import { saveLanguage, saveName } from "./actions";
import styles from "./settings.module.css";

// The languages by their own names, so each is recognisable in either.
const LANGUAGE_NAMES = { hr: "Hrvatski", en: "English" } as const;

// Settings as grouped rows, like the phone's own: each row shows its value
// and opens in place to change it.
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
      <Topbar student={student} back={BACK_MORE} />
      <h1 className="title page-title">{s.title}</h1>

      {/* On a computer Više beside it already shows who this is. */}
      <div className={`phone-only ${styles.me}`}>
        <span className={styles.avatar} aria-hidden>
          {student.name[0]?.toUpperCase()}
        </span>
        <span>
          <b>{student.name}</b>
          <small>{student.email}</small>
        </span>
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

      <h2 className={styles.group}>{s.profile}</h2>
      <div className={styles.rows}>
        <details className={styles.row} open={!!error}>
          <summary>
            <span>{s.name}</span>
            <span className={styles.value}>{student.name}</span>
          </summary>
          <form action={saveName} className={styles.editor}>
            <input
              name="name"
              defaultValue={student.chosenName ?? ""}
              placeholder={studentName(student.email)}
              maxLength={40}
              autoComplete="nickname"
              aria-label={s.name}
            />
            <small>{s.nameHint(studentName(student.email))}</small>
            <button type="submit" className="btn">
              {t.save}
            </button>
          </form>
        </details>
        <div className={`${styles.row} ${styles.fixed}`}>
          <span>{s.email}</span>
          <span className={styles.plain}>{student.email}</span>
        </div>
      </div>
      <p className={styles.note}>{s.emailHint}</p>

      <h2 className={styles.group}>{s.app}</h2>
      <div className={styles.rows}>
        <details className={styles.row}>
          <summary>
            <span>{s.language}</span>
            <span className={styles.value}>{LANGUAGE_NAMES[student.language]}</span>
          </summary>
          <div className={styles.editor}>
            <div className={styles.languages} role="radiogroup" aria-label={s.language}>
              {(["hr", "en"] as const).map((value) => (
                <form key={value} action={saveLanguage}>
                  <input type="hidden" name="language" value={value} />
                  <button type="submit" role="radio" aria-checked={student.language === value} lang={value}>
                    {LANGUAGE_NAMES[value]}
                  </button>
                </form>
              ))}
            </div>
            <small>{s.languageHint}</small>
          </div>
        </details>
        <details className={styles.row}>
          <summary>
            <span>{t.theme.label}</span>
            <span className={styles.value}>
              <ThemeName />
            </span>
          </summary>
          <div className={styles.editor}>
            <ThemeChoice />
            <small>{s.themeHint}</small>
          </div>
        </details>
      </div>

      <div className={`${styles.rows} ${styles.signOut}`}>
        <SignOutButton />
      </div>
    </I18nProvider>
  );
}
