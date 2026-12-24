"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { signOut } from "@/app/auth/actions";
import { useI18n } from "@/i18n/I18n";
import { forgetOfflineCopies } from "./OfflineSupport";
import styles from "./Menu.module.css";

type Item = { href: string; label: string; icon: React.ReactNode };

const ICONS = {
  plan: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  costs: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  trips: <path d="M3 12l18-8-8 18-2-8-8-2z" />,
  admin: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M17 7v6M14 10h6" />
    </>
  ),
  categories: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
    </>
  ),
  export: <path d="M12 3v12M7 10l5 5 5-5M4 19h16" />,
  bin: <path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v5M14 11v5" />,
  signOut: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
};

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

// The secondary ≡ menu. Closes on a tap outside, on Escape, on choosing an item,
// and when Next.js hides the page, so it is never found open on returning.
export function Menu({ name, email, isAdmin }: { name: string; email: string; isAdmin: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useLayoutEffect(() => () => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const items: Item[] = [
    { href: "/", label: t.menu.plan, icon: ICONS.plan },
    { href: "/troskovi", label: t.menu.costs, icon: ICONS.costs },
    { href: "/putovanja", label: t.menu.trips, icon: ICONS.trips },
    { href: "/kategorije", label: t.menu.categories, icon: ICONS.categories },
    { href: "/izvoz", label: t.menu.export, icon: ICONS.export },
    { href: "/kos", label: t.menu.bin, icon: ICONS.bin },
    { href: "/postavke", label: t.menu.settings, icon: ICONS.settings },
    ...(isAdmin ? [{ href: "/admin", label: t.menu.admin, icon: ICONS.admin }] : []),
  ];

  return (
    <div className={styles.menu}>
      <button
        type="button"
        className={styles.trigger}
        aria-label={open ? t.menu.close : t.menu.open}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={open ? styles.barsOpen : styles.bars} />
      </button>

      {open && (
        <>
          <button
            type="button"
            className={styles.backdrop}
            aria-label={t.menu.close}
            tabIndex={-1}
            onClick={() => setOpen(false)}
          />
          <nav className={styles.panel}>
            <div className={styles.who}>
              <span className={styles.avatar}>{name[0]?.toUpperCase()}</span>
              <span className={styles.email}>
                <b>{name}</b>
                {email}
              </span>
            </div>
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={styles.item}
                aria-current={pathname === item.href ? "page" : undefined}
                onNavigate={() => setOpen(false)}
                onClick={() => setOpen(false)}
              >
                <Icon>{item.icon}</Icon>
                {item.label}
              </Link>
            ))}
            <form action={signOut} onSubmit={forgetOfflineCopies} className={styles.signOut}>
              <button type="submit" className={styles.item}>
                <Icon>{ICONS.signOut}</Icon>
                {t.menu.signOut}
              </button>
            </form>
          </nav>
        </>
      )}
    </div>
  );
}
