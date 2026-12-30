"use client";

import { useSelectedLayoutSegments } from "next/navigation";
import { createContext, Suspense, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/I18n";

const FORMS = new Set(["novi", "novo", "uredi"]);
// The lists themselves; any other address is something opened from one (Više's
// pages, such as /kategorije, have a single segment too).
const LISTS = new Set(["troskovi", "putovanja", "vise"]);

// On a computer the list on the left can be put away, the open screen then
// taking the whole width (a Trip's plan sits beside its map). Only while
// the Student stays in this part of the app: leaving it brings the list back.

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
  const [hidden, setHidden] = useState(false);
  // Hidden when the Student goes to another part (Next.js keeps it): the list is back.
  useLayoutEffect(() => () => setHidden(false), []);
  const index = segments.length === 0 || (segments.length === 1 && LISTS.has(segments[0]));
  const at = shown ?? (index ? "index" : FORMS.has(segments[segments.length - 1]) ? "form" : "detail");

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
  // The usual side-bar sign: on the list to put it away, at the left edge to bring it back.
  // Više's menu is narrow and stays (its pages need no more room).
  const toggle = at === "detail" && kind !== "more" && (
    <button
      type="button"
      className="desk-only pane-toggle"
      aria-pressed={roomy}
      aria-label={roomy ? t.panes.showList[kind] : t.panes.hideList}
      title={roomy ? t.panes.showList[kind] : t.panes.hideList}
      onClick={() => setHidden(!roomy)}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
        <path d="M9.5 4.5v15" />
        <path d={roomy ? "M13.5 10l2 2-2 2" : "M16 10l-2 2 2 2"} />
      </svg>
    </button>
  );
  return (
    <div className="panes" data-kind={kind} data-at={at} data-hidden={roomy || undefined}>
      <div className="pane-list">
        {!roomy && toggle}
        {list}
      </div>
      <div className="pane-main" onClick={at === "form" ? (e) => e.target === e.currentTarget && closeForm() : undefined}>
        {roomy && toggle}
        <Roomy.Provider value={roomy}>{children}</Roomy.Provider>
      </div>
    </div>
  );
}
