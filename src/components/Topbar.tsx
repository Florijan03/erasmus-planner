import Link from "next/link";
import type { Student } from "@/lib/auth";
import { dictionary, type Dictionary } from "@/i18n/dictionary";
import { TabBar } from "./TabBar";

// Where a screen's back link leads: the screen one level up, by name. The
// label is either a menu entry (translated) or a name such as a Trip's.
export type Back = { href: string; label: string } | { href: string; menu: keyof Dictionary["menu"] };

export const BACK_HOME: Back = { href: "/", menu: "plan" };
export const BACK_TRIPS: Back = { href: "/putovanja", menu: "trips" };
export const BACK_COSTS: Back = { href: "/troskovi", menu: "costs" };
export const BACK_MORE: Back = { href: "/vise", menu: "more" };

// The top line of every screen and the tab bar at the bottom. Inner screens
// start with a link to the screen above them, as on an iPhone; a tab's first
// screen has no top line, so its title sits at the top.
export function Topbar({ student, back }: { student: Student; back?: Back }) {
  const t = dictionary(student.language);
  return (
    <>
      {back ? (
        <div className="topbar">
          <Link href={back.href} className="back">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {"menu" in back ? t.menu[back.menu] : back.label}
          </Link>
        </div>
      ) : (
        <div className="topbar root" />
      )}
      <TabBar />
    </>
  );
}
