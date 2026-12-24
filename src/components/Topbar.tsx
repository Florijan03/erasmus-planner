import Link from "next/link";
import type { Student } from "@/lib/auth";
import { Menu } from "./Menu";

// Where a screen's back link leads: the screen one level up, by name.
export type Back = { href: string; label: string };

export const BACK_HOME: Back = { href: "/", label: "Moj plan" };
export const BACK_TRIPS: Back = { href: "/putovanja", label: "Putovanja" };
export const BACK_COSTS: Back = { href: "/troskovi", label: "Moji troškovi" };

// The top line of every screen, with the secondary ≡ menu. Inner screens
// start with a link to the screen above them, as on an iPhone.
export function Topbar({
  student,
  back,
  label = "Erasmus planer",
}: {
  student: Student;
  back?: Back;
  label?: string;
}) {
  return (
    <div className="topbar">
      {back ? (
        <Link href={back.href} className="back">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {back.label}
        </Link>
      ) : (
        <span>{label}</span>
      )}
      <Menu name={student.name} email={student.email} isAdmin={student.isAdmin} />
    </div>
  );
}
