import Link from "next/link";
import type { Student } from "@/lib/auth";
import { dictionary, type Dictionary } from "@/i18n/dictionary";
import { Menu } from "./Menu";

// Where a screen's back link leads: the screen one level up, by name. The
// label is either a menu entry (translated) or a name such as a Trip's.
export type Back = { href: string; label: string } | { href: string; menu: keyof Dictionary["menu"] };

export const BACK_HOME: Back = { href: "/", menu: "plan" };
export const BACK_TRIPS: Back = { href: "/putovanja", menu: "trips" };
export const BACK_COSTS: Back = { href: "/troskovi", menu: "costs" };

// The top line of every screen, with the secondary ≡ menu. Inner screens
// start with a link to the screen above them, as on an iPhone.
// `compact` is for the overview: only the menu, so the stay's name sits at the top.
export function Topbar({
  student,
  back,
  label,
  compact = false,
}: {
  student: Student;
  back?: Back;
  label?: string;
  compact?: boolean;
}) {
  const t = dictionary(student.language);
  return (
    <div className={compact ? "topbar compact" : "topbar"}>
      {back ? (
        <Link href={back.href} className="back">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {"menu" in back ? t.menu[back.menu] : back.label}
        </Link>
      ) : (
        <span>{compact ? null : (label ?? t.appName)}</span>
      )}
      <Menu name={student.name} email={student.email} isAdmin={student.isAdmin} />
    </div>
  );
}
