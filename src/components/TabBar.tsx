"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/I18n";
import { MORE_ICON, NAV_ICONS, NavIcon } from "./NavIcon";

// The tab each screen belongs to: inner screens light up the tab they were
// reached from, as in an iPhone app. Tapping a tab goes to its first screen.
export const TABS = [
  { href: "/", key: "plan", icon: NAV_ICONS.plan, owns: [] as string[] },
  { href: "/troskovi", key: "costs", icon: NAV_ICONS.costs, owns: ["/troskovi", "/trosak"] },
  { href: "/putovanja", key: "trips", icon: NAV_ICONS.trips, owns: ["/putovanja", "/putovanje"] },
  { href: "/vise", key: "more", icon: MORE_ICON, owns: ["/vise", "/kategorije", "/izvoz", "/kos", "/postavke", "/admin"] },
] as const;

export function tabOf(pathname: string) {
  const owner = TABS.find((tab) => tab.owns.some((p) => pathname === p || pathname.startsWith(`${p}/`)));
  return owner?.href ?? "/";
}

export function TabBar() {
  const { t } = useI18n();
  const pathname = usePathname();
  const current = tabOf(pathname);

  return (
    <nav className="tabbar" aria-label={t.menu.tabs}>
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={tab.href === current ? "on" : undefined}
          aria-current={tab.href === pathname ? "page" : undefined}
        >
          <NavIcon>{tab.icon}</NavIcon>
          {t.tabs[tab.key]}
        </Link>
      ))}
    </nav>
  );
}
