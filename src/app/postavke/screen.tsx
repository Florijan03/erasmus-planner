import { studentName } from "@/components/names";
import { BACK_HOME, Topbar } from "@/components/Topbar";
import { ThemeChoice } from "@/components/ThemeChoice";
import type { Student } from "@/lib/auth";
import { saveName } from "./actions";
import styles from "./settings.module.css";

const ERRORS: Record<string, string> = {
  predugo: "Ime može imati najviše 40 znakova.",
  spremanje: "Spremanje nije uspjelo. Pokušaj ponovno.",
};

// Settings: the Student's profile and the look of the app.
export function SettingsScreen({
  student,
  greska,
  spremljeno,
}: {
  student: Student;
  greska?: string;
  spremljeno?: string;
}) {
  const error = greska ? ERRORS[greska] : undefined;

  return (
    <>
      <Topbar student={student} back={BACK_HOME} />
      <h1 className="title page-title">Postavke</h1>

      <section className={styles.section}>
        <h2>Profil</h2>
        <form action={saveName} className={styles.profile}>
          <label className={styles.field}>
            <span>Ime</span>
            <input
              name="name"
              defaultValue={student.chosenName ?? ""}
              placeholder={studentName(student.email)}
              maxLength={40}
              autoComplete="nickname"
            />
            <small>Ovako te vide drugi studenti. Ako ostaviš prazno, piše „{studentName(student.email)}”.</small>
          </label>
          <div className={styles.field}>
            <span>E-mail</span>
            <p className={styles.email}>{student.email}</p>
            <small>Ovim e-mailom se prijavljuješ; ne može se promijeniti.</small>
          </div>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {spremljeno === "ime" && !error && (
            <p className={styles.saved} role="status">
              Ime je spremljeno.
            </p>
          )}
          <button type="submit" className="btn">
            Spremi
          </button>
        </form>
      </section>

      <section className={styles.section}>
        <h2>Tema</h2>
        <p className={styles.hint}>Vrijedi samo na ovom uređaju.</p>
        <ThemeChoice />
      </section>
    </>
  );
}
