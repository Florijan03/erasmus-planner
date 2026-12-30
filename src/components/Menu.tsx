"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { signOut } from "@/app/auth/actions";
import { useI18n } from "@/i18n/I18n";
import { forgetOfflineCopies } from "./OfflineSupport";
import { NAV_ICONS as ICONS, NavIcon as Icon } from "./NavIcon";
import styles from "./Menu.module.css";

type Item = { href: string; label: string; icon: React.ReactNode };

// The ≡ menu of the app in a browser (opened from the home screen it has the
// tab bar instead). Closes on a tap outside, on Escape, on choosing an item,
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

  // The three main screens, then the same groups as Više: Plan, Aplikacija.
  const groups: { label?: string; items: Item[] }[] = [
    {
      items: [
        { href: "/", label: t.menu.plan, icon: ICONS.plan },
        { href: "/troskovi", label: t.menu.costs, icon: ICONS.costs },
        { href: "/putovanja", label: t.menu.trips, icon: ICONS.trips },
      ],
    },
    {
      label: t.more.plan,
      items: [
        { href: "/kategorije", label: t.menu.categories, icon: ICONS.categories },
        { href: "/izvoz", label: t.menu.export, icon: ICONS.export },
        { href: "/kos", label: t.menu.bin, icon: ICONS.bin },
      ],
    },
    {
      label: t.more.app,
      items: [
        { href: "/postavke", label: t.menu.settings, icon: ICONS.settings },
        ...(isAdmin ? [{ href: "/admin", label: t.menu.admin, icon: ICONS.admin }] : []),
      ],
    },
  ];

  return (
    <div className={`${styles.menu} only-web`}>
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
            {groups.map((group) => (
              <div key={group.label ?? "main"} className={group.label ? styles.group : undefined}>
                {group.label && <p className={styles.groupLabel}>{group.label}</p>}
                {group.items.map((item) => (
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
              </div>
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
