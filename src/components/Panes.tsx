"use client";

import { useSelectedLayoutSegments } from "next/navigation";
import { createContext, Suspense, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useI18n } from "@/i18n/I18n";

const FORMS = new Set(["novi", "novo", "uredi"]);

// On a computer the list on the left can be put away, the open screen then
// taking the whole width (a Trip's plan sits beside its map). Remembered in
// this browser.
const HIDDEN = "popis-skriven";
const hiddenNow = () => {
  try {
    return localStorage.getItem(HIDDEN) === "1";
  } catch {
    return false;
  }
};
const onHidden = (change: () => void) => {
  window.addEventListener(HIDDEN, change);
  window.addEventListener("storage", change);
  return () => {
    window.removeEventListener(HIDDEN, change);
    window.removeEventListener("storage", change);
  };
};
function setHidden(hidden: boolean) {
  try {
    localStorage.setItem(HIDDEN, hidden ? "1" : "0");
  } catch {}
  window.dispatchEvent(new Event(HIDDEN));
}

// Whether the open screen has the whole width (the list put away).
const Roomy = createContext(false);
export const useRoomy = () => useContext(Roomy);

type Props = {
  kind: "costs" | "trips" | "more";
  list: ReactNode;
  shown?: "index" | "detail" | "form"; // for the previews, which have no layout
  children: ReactNode;
};

// Troškovi, Putovanja and Više on a computer: the list stays on the left
// while the chosen Cost, Trip or page opens on the right, and a form opens
// as a dialog over both. On a phone only one of the two shows at a time:
// the list on its own screen, anything else on its own.
// Which side shows depends on the address, known only at request time.
export function Panes(props: Props) {
  return (
    <Suspense
      fallback={
        <main className="page">
          <p className="skeleton">…</p>
        </main>
      }
    >
      <ChosenPanes {...props} />
    </Suspense>
  );
}

function ChosenPanes({ kind, list, shown, children }: Props) {
  const { t } = useI18n();
  const segments = useSelectedLayoutSegments();
  const hidden = useSyncExternalStore(onHidden, hiddenNow, () => false);
  const at = shown ?? (segments.length <= 1 ? "index" : FORMS.has(segments[segments.length - 1]) ? "form" : "detail");

  // A form's dialog closes, as its back link does, on a click beside it or
  // on Escape (on a computer; on a phone the form is its own screen).
  const closeForm = () => {
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    const back = [...document.querySelectorAll<HTMLElement>(".pane-main .topbar .back")].find((a) => a.offsetParent);
    back?.click();
  };
  useEffect(() => {
    if (at !== "form") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeForm();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [at]);

  const roomy = hidden && at === "detail";
  return (
    <div className="panes" data-kind={kind} data-at={at} data-hidden={roomy || undefined}>
      <div className="pane-list">{list}</div>
      <div className="pane-main" onClick={at === "form" ? (e) => e.target === e.currentTarget && closeForm() : undefined}>
        {at === "detail" && (
          <button type="button" className="desk-only pane-toggle" aria-pressed={roomy} onClick={() => setHidden(!roomy)}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={roomy ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
            </svg>
            {roomy ? t.panes.showList[kind] : t.panes.hideList}
          </button>
        )}
        <Roomy.Provider value={roomy}>{children}</Roomy.Provider>
      </div>
    </div>
  );
}
