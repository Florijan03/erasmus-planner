import { BACK_HOME, Topbar } from "@/components/Topbar";
import { ThemeChoice } from "@/components/ThemeChoice";
import type { Student } from "@/lib/auth";
import styles from "./settings.module.css";

// Settings. For now only the look of the app.
export function SettingsScreen({ student }: { student: Student }) {
  return (
    <>
      <Topbar student={student} back={BACK_HOME} />
      <h1 className="title page-title">Postavke</h1>

      <section className={styles.section}>
        <h2>Tema</h2>
        <p className={styles.hint}>Vrijedi samo na ovom uređaju.</p>
        <ThemeChoice />
      </section>
    </>
  );
}
