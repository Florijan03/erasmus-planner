import Link from "next/link";
import { CurrentLink } from "@/components/CurrentLink";
import { NAV_ICONS, NavIcon } from "@/components/NavIcon";
import { BACK_TAB_ROOT, Topbar } from "@/components/Topbar";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import type { Student } from "@/lib/auth";
import styles from "./more.module.css";

// The fourth tab: everything that isn't a tab of its own, as grouped rows.
export function MoreScreen({ student }: { student: Student }) {
  const t = dictionary(student.language);
  const m = t.menu;
  const row = (href: string, label: string, icon: React.ReactNode) => (
    <CurrentLink href={href} className={styles.row}>
      <span className={styles.icon}>
        <NavIcon>{icon}</NavIcon>
      </span>
      <span className={styles.label}>{label}</span>
      <span className={styles.chevron} aria-hidden />
    </CurrentLink>
  );

  return (
    <I18nProvider lang={student.language}>
      <Topbar student={student} back={BACK_TAB_ROOT} />
      <h1 className="title page-title">{t.more.title}</h1>

      <Link href="/postavke" className={styles.me}>
        <span className={styles.avatar} aria-hidden>
          {student.name[0]?.toUpperCase()}
        </span>
        <span className={styles.label}>
          <b>{student.name}</b>
          <small>{student.email}</small>
        </span>
        <span className={styles.chevron} aria-hidden />
      </Link>

      <h2 className={styles.group}>{t.more.plan}</h2>
      <div className={styles.rows}>
        {row("/kategorije", m.categories, NAV_ICONS.categories)}
        {row("/izvoz", m.export, NAV_ICONS.export)}
        {row("/kos", m.bin, NAV_ICONS.bin)}
      </div>

      <h2 className={styles.group}>{t.more.app}</h2>
      <div className={styles.rows}>
        {row("/postavke", m.settings, NAV_ICONS.settings)}
        {student.isAdmin && row("/admin", m.admin, NAV_ICONS.admin)}
      </div>
    </I18nProvider>
  );
}
