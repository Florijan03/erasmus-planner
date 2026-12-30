"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { signOut } from "@/app/auth/actions";
import { useI18n } from "@/i18n/I18n";
import { MORE_ICON, NAV_ICONS, NavIcon } from "./NavIcon";
import { forgetOfflineCopies } from "./OfflineSupport";
import { Orange } from "./Orange";
import { TripCostPicker, type PickTrip } from "./TripCostPicker";
import { TABS, tabOf } from "./TabBar";
import styles from "./DeskBar.module.css";

// On a computer the tab bar, the + and the ≡ menu become one bar across the
// top: the four parts of the app as tabs, "+ Dodaj" with the same two
// choices as the + sheet, and the Student's own menu under their initial.
export function DeskBarView({
  name,
  email,
  isAdmin,
  trips,
}: {
  name: string;
  email: string;
  isAdmin: boolean;
  trips: PickTrip[];
}) {
  const { t } = useI18n();
  const pathname = usePathname();
  const current = tabOf(pathname);
  const [open, setOpen] = useState<"add" | "me" | null>(null);
  const close = () => setOpen(null);

  useLayoutEffect(() => () => setOpen(null), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const items = [
    { href: "/kategorije", label: t.menu.categories, icon: NAV_ICONS.categories },
    { href: "/izvoz", label: t.menu.export, icon: NAV_ICONS.export },
    { href: "/kos", label: t.menu.bin, icon: NAV_ICONS.bin },
    { href: "/postavke", label: t.menu.settings, icon: NAV_ICONS.settings },
    ...(isAdmin ? [{ href: "/admin", label: t.menu.admin, icon: NAV_ICONS.admin }] : []),
  ];

  return (
    <header className={`deskbar ${styles.bar}`}>
      <div className="strip" aria-hidden />
      <div className={styles.row}>
        <Link href="/" className={styles.logo}>
          <Orange size={24} leaf />
          Erasmus planer
        </Link>
        <nav className={styles.tabs} aria-label={t.menu.tabs}>
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className={tab.href === current ? styles.on : undefined}
              aria-current={tab.href === pathname ? "page" : undefined}
            >
              <NavIcon>{tab.key === "more" ? MORE_ICON : tab.icon}</NavIcon>
              {t.tabs[tab.key]}
            </Link>
          ))}
        </nav>

        <div className={styles.end}>
          <div className={styles.anchor}>
            <button
              type="button"
              className={`btn ${styles.add}`}
              aria-expanded={open === "add"}
              onClick={() => setOpen(open === "add" ? null : "add")}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
              {t.add.open}
            </button>
            {open === "add" && (
              <div className={styles.pop} role="dialog" aria-label={t.add.title}>
                <h2>{t.add.title}</h2>
                <Link href="/trosak/novi" className={styles.choice} onClick={close}>
                  <span className={styles.icon}>
                    <NavIcon><path d="M4 11l8-7 8 7M6 10v10h12V10" /></NavIcon>
                  </span>
                  <span>
                    <b>{t.add.stayCost}</b>
                    <small>{t.add.stayCostHint}</small>
                  </span>
                </Link>
                <Link href="/putovanje/novo" className={styles.choice} onClick={close}>
                  <span className={`${styles.icon} ${styles.dashed}`}>
                    <NavIcon><path d="M12 5v14M5 12h14" /></NavIcon>
                  </span>
                  <span>
                    <b>{t.add.newTrip}</b>
                    <small>{t.add.newTripHint}</small>
                  </span>
                </Link>
                <TripCostPicker trips={trips} onPick={close} />
              </div>
            )}
          </div>

          <div className={styles.anchor}>
            <button
              type="button"
              className={styles.me}
              aria-label={t.menu.open}
              aria-expanded={open === "me"}
              onClick={() => setOpen(open === "me" ? null : "me")}
            >
              <span className={styles.avatar} aria-hidden>
                {name[0]?.toUpperCase()}
              </span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            {open === "me" && (
              <nav className={`${styles.pop} ${styles.menu}`}>
                <div className={styles.who}>
                  <span className={styles.avatar} aria-hidden>
                    {name[0]?.toUpperCase()}
                  </span>
                  <span>
                    <b>{name}</b>
                    <small>{email}</small>
                  </span>
                </div>
                {items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={styles.item}
                    aria-current={pathname === item.href ? "page" : undefined}
                    onClick={close}
                  >
                    <NavIcon>{item.icon}</NavIcon>
                    {item.label}
                  </Link>
                ))}
                <form action={signOut} onSubmit={forgetOfflineCopies} className={styles.signOut}>
                  <button type="submit" className={styles.item}>
                    <NavIcon>{NAV_ICONS.signOut}</NavIcon>
                    {t.menu.signOut}
                  </button>
                </form>
              </nav>
            )}
          </div>
        </div>
      </div>
      {open && (
        <button type="button" className={styles.backdrop} aria-label={t.menu.close} tabIndex={-1} onClick={close} />
      )}
    </header>
  );
}
