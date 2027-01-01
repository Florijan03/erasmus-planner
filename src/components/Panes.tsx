"use client";

import { useSelectedLayoutSegments } from "next/navigation";
import { createContext, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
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

// The list's width on a computer, dragged by its edge: between these, the
// open screen keeping at least MAIN_MIN beside it; let go narrower than
// HIDE_AT and the list is put away. Kept per part of the app, on this computer.
const LIST_WIDTH = { costs: 460, trips: 460, more: 340 };
const LIST_MIN = 300;
const LIST_MAX = 480;
const MAIN_MIN = 560;
const HIDE_AT = 220;
const widthKey = (kind: string) => `sirina-popisa-${kind}`;

function storedWidth(kind: keyof typeof LIST_WIDTH): number {
  try {
    const n = Number(localStorage.getItem(widthKey(kind)));
    if (n >= LIST_MIN && n <= LIST_MAX) return n;
  } catch {}
  return LIST_WIDTH[kind];
}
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
  const [hidden, setHiddenNow] = useState(false);
  // Hidden when the Student goes to another part (Next.js keeps it): the list is back.
  useLayoutEffect(() => () => setHiddenNow(false), []);
  // Put away or brought back, the list's column narrows or widens smoothly.
  const [moving, setMoving] = useState(false);
  const setHidden = (next: boolean) => {
    setMoving(true);
    setHiddenNow(next);
    setTimeout(() => setMoving(false), 320);
  };
  // The width kept on this computer, and while the edge is dragged, where it is.
  const kept = useSyncExternalStore(
    (change) => {
      window.addEventListener("storage", change);
      window.addEventListener("list-width", change);
      return () => {
        window.removeEventListener("storage", change);
        window.removeEventListener("list-width", change);
      };
    },
    () => storedWidth(kind),
    () => LIST_WIDTH[kind],
  );
  const [dragged, setWidth] = useState<number | null>(null);
  const width = dragged ?? kept;
  const keepWidth = (w: number) => {
    try {
      localStorage.setItem(widthKey(kind), String(w));
    } catch {}
    setWidth(null);
    window.dispatchEvent(new Event("list-width"));
  };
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
  // Only Troškovi and Putovanja put their list away (Više's menu stays).
  const canHide = at === "detail" && kind !== "more";
  return (
    <div
      className="panes"
      data-kind={kind}
      data-at={at}
      data-hidden={roomy || undefined}
      data-moving={moving || undefined}
      style={{ "--list-w": `${width}px` } as CSSProperties}
    >
      {at !== "form" && !roomy && (
        <ListEdge
          width={width}
          canHide={canHide}
          onWidth={setWidth}
          onDone={keepWidth}
          onHide={() => setHidden(true)}
          reset={LIST_WIDTH[kind]}
        />
      )}
      <div className="pane-list" inert={roomy || undefined}>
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

// The edge between the list and the open screen, on a computer: dragged, it
// sets the list's width; a double click brings back the usual one; with the
// keyboard the arrows widen and narrow it and Enter puts the list away.
function ListEdge({
  width,
  canHide,
  onWidth,
  onDone,
  onHide,
  reset,
}: {
  width: number;
  canHide: boolean;
  onWidth: (w: number) => void;
  onDone: (w: number) => void;
  onHide: () => void;
  reset: number;
}) {
  const { t } = useI18n();
  const drag = useRef<{ x: number; w: number } | null>(null);
  const [tip, setTip] = useState<string | null>(null);
  const [away, setAway] = useState(false); // dragged so narrow that letting go puts the list away
  const widest = () => Math.max(LIST_MIN, Math.min(LIST_MAX, window.innerWidth - MAIN_MIN));
  const clamp = (w: number) => Math.max(LIST_MIN, Math.min(widest(), w));
  return (
    <div
      className="desk-only pane-edge"
      role="separator"
      aria-orientation="vertical"
      aria-label={t.panes.width}
      aria-valuemin={LIST_MIN}
      aria-valuemax={LIST_MAX}
      aria-valuenow={Math.round(width)}
      tabIndex={0}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, w: width };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.preventDefault();
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const raw = drag.current.w + e.clientX - drag.current.x;
        const hiding = canHide && raw < HIDE_AT;
        setAway(hiding);
        setTip(hiding ? t.panes.letGoToHide : raw > widest() ? t.panes.widest(Math.round(widest())) : null);
        onWidth(Math.max(canHide ? HIDE_AT - 40 : LIST_MIN, Math.min(widest(), raw)));
      }}
      onPointerUp={(e) => {
        if (!drag.current) return;
        const raw = drag.current.w + e.clientX - drag.current.x;
        const from = drag.current.w;
        drag.current = null;
        setTip(null);
        setAway(false);
        if (canHide && raw < HIDE_AT) {
          onDone(from); // back to the width it had, for when the list comes back
          onHide();
        } else onDone(clamp(raw));
      }}
      onPointerCancel={() => {
        drag.current = null;
        setTip(null);
        setAway(false);
        onDone(clamp(width));
      }}
      onDoubleClick={() => onDone(reset)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          onDone(clamp(width + (e.key === "ArrowLeft" ? -20 : 20)));
        } else if (e.key === "Enter" && canHide) onHide();
      }}
      title={t.panes.widthHint}
    >
      <span aria-hidden />
      {tip && (
        <b className={away ? "pane-edge-tip pane-edge-away" : "pane-edge-tip"} aria-live="polite">
          {tip}
        </b>
      )}
    </div>
  );
}
