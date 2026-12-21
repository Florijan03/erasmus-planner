"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { signOut } from "@/app/auth/actions";
import styles from "./Menu.module.css";

type Item = { href: string; label: string; icon: React.ReactNode };

const ICONS = {
  plan: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  admin: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M17 7v6M14 10h6" />
    </>
  ),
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
export function Menu({ email, isAdmin }: { email: string; isAdmin: boolean }) {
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
    { href: "/", label: "Moj plan", icon: ICONS.plan },
    ...(isAdmin ? [{ href: "/admin", label: "Admin", icon: ICONS.admin }] : []),
  ];

  return (
    <div className={styles.menu}>
      <button
        type="button"
        className={styles.trigger}
        aria-label={open ? "Zatvori izbornik" : "Izbornik"}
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
            aria-label="Zatvori izbornik"
            tabIndex={-1}
            onClick={() => setOpen(false)}
          />
          <nav className={styles.panel}>
            <div className={styles.who}>
              <span className={styles.avatar}>{email[0]?.toUpperCase()}</span>
              <span className={styles.email}>{email}</span>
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
            <form action={signOut} className={styles.signOut}>
              <button type="submit" className={styles.item}>
                <Icon>{ICONS.signOut}</Icon>
                Odjava
              </button>
            </form>
          </nav>
        </>
      )}
    </div>
  );
}
