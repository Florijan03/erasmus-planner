import Link from "next/link";
import type { Student } from "@/lib/auth";
import { dictionary, type Dictionary } from "@/i18n/dictionary";
import { DeskStrip } from "./DeskStrip";
import { Menu } from "./Menu";
import { BackLink } from "./NavHistory";
import { TabBar } from "./TabBar";

// Where a screen's back link leads: the screen one level up, by name. The
// label is either a menu entry (translated) or a name such as a Trip's.
// `web` is where it leads instead in a browser, which has no Više tab.
export type Back = ({ href: string; label: string } | { href: string; menu: keyof Dictionary["menu"] }) & {
  web?: Back;
  tabRoot?: boolean;
};

export const BACK_HOME: Back = { href: "/", menu: "plan" };
// A tab's own screen (Troškovi, Putovanja, Više): in the home-screen app the
// tab bar is the way around, so it has no back link there.
export const BACK_TAB_ROOT: Back = { ...BACK_HOME, tabRoot: true };
export const BACK_TRIPS: Back = { href: "/putovanja", menu: "trips" };
export const BACK_COSTS: Back = { href: "/troskovi", menu: "costs" };
export const BACK_MORE: Back = { href: "/vise", menu: "more", web: BACK_HOME };

// The top line of every screen: a back link top left to the screen above, as
// on an iPhone, and on a Cost or Trip "Uredi" top right. In a browser it also
// holds the ≡ menu; opened from the home screen the app has the tab bar at
// the bottom instead (see THEME_SCRIPT).
export function Topbar({
  student,
  back,
  action,
  strip,
}: {
  student: Student;
  back?: Back;
  action?: { href: string; label: string };
  strip?: string; // a Trip's colour for the band of tiles on its screens
}) {
  const t = dictionary(student.language);
  const link = (to: Back, className: string) => (
    <BackLink
      href={to.href}
      className={className}
      icon={
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
          <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      }
    >
      {"menu" in to ? t.menu[to.menu] : to.label}
    </BackLink>
  );
  return (
    <>
      {strip && (
        <>
          <div className="strip" style={{ "--strip": strip } as React.CSSProperties} aria-hidden />
          <DeskStrip colour={strip} />
        </>
      )}
      <div className={!back ? "topbar root" : back.tabRoot ? "topbar tab-root" : "topbar"}>
        {back ? (
          back.tabRoot ? (
            link(back, "back only-web")
          ) : back.web ? (
            <>
              {link(back, "back only-app")}
              {link(back.web, "back only-web")}
            </>
          ) : (
            link(back, "back")
          )
        ) : (
          <span />
        )}
        <span className="topbar-end">
          {action && (
            <Link href={action.href} className="topbar-action">
              {action.label}
            </Link>
          )}
          <Menu name={student.name} email={student.email} isAdmin={student.isAdmin} />
        </span>
      </div>
      <TabBar />
    </>
  );
}
