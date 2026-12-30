"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PinMap, PlanMap, type MapItem } from "@/components/PlaceMaps";
import { useI18n } from "@/i18n/I18n";
import type { PlanPlace, Spot } from "@/plan";
import { findNear } from "../planActions";
import styles from "./plan.module.css";

// Places near the Trip matching `query`, asked half a second after typing
// stops (from three letters); none without a place to search round.
export function useNearSearch(query: string, near: PlanPlace | null) {
  const q = query.trim();
  const [found, setFound] = useState<{ q: string; spots: Spot[] }>({ q: "", spots: [] });
  useEffect(() => {
    if (!near || q.length < 3) return;
    const id = setTimeout(async () => {
      const spots = await findNear(q, near);
      setFound({ q, spots });
    }, 450);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the point, not the object
  }, [q, near?.lat, near?.lng]);
  const active = !!near && q.length >= 3;
  return { active, waiting: active && found.q !== q, spots: found.q === q ? found.spots : [] };
}

// A field with its suggestions as a list dropping over what is below it,
// scrolling on its own. It stays when the keyboard is put away and goes on a
// tap outside it, its ✕ or Escape; typing brings it back.
// On a phone it hangs right under the field (fixed placing goes astray when
// the keyboard moves the screen), and the field moves up to make room above
// the keyboard; on a computer it is drawn over the page, so no sheet cuts it off.
export function Combo({ field, children }: { field: React.ReactNode; children: (close: () => void) => React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  const [wide] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches);
  const close = () => setOpen(false);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const input = box.current?.querySelector("input");
      const el = list.current;
      if (!input || !el || !box.current) return;
      const r = input.getBoundingClientRect();
      const view = window.visualViewport;
      const bottom = view ? view.offsetTop + view.height : window.innerHeight;
      el.style.maxHeight = `${Math.max(140, Math.min(wide ? 300 : 260, bottom - r.bottom - 12))}px`;
      if (!wide) return;
      el.style.left = `${r.left}px`;
      el.style.top = `${r.bottom + 4}px`;
      el.style.width = `${r.width}px`;
      el.style.setProperty("--tile", getComputedStyle(box.current).getPropertyValue("--tile"));
    };
    place();
    const view = window.visualViewport;
    view?.addEventListener("resize", place);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    const outside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!box.current?.contains(target) && !list.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => {
      view?.removeEventListener("resize", place);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", outside);
    };
  });

  // On a phone, once the keyboard is up, the field goes to the top of the
  // screen so its suggestions have room above the keyboard.
  function makeRoom() {
    if (wide) return;
    setTimeout(() => box.current?.scrollIntoView({ block: "start", behavior: "smooth" }), 350);
  }

  const dropdown = (
    // Pressing a suggestion keeps the field's focus, so the tap lands.
    <div ref={list} className={wide ? styles.dropdown : styles.dropdownInline} onPointerDown={(e) => e.preventDefault()}>
      {children(close)}
    </div>
  );
  return (
    <div
      ref={box}
      className={styles.combo}
      onFocus={() => {
        setOpen(true);
        makeRoom();
      }}
      onInput={() => setOpen(true)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          close();
        }
      }}
    >
      {field}
      {open && (wide ? typeof document !== "undefined" && createPortal(dropdown, document.body) : dropdown)}
    </div>
  );
}

// The suggestions under a name, and the way to a pin by hand where there is one.
export function Suggestions({
  search,
  onPick,
  onByHand,
  onClose,
}: {
  search: ReturnType<typeof useNearSearch>;
  onPick: (spot: Spot) => void;
  onByHand?: () => void; // put a pin by hand, where there is that
  onClose?: () => void; // the list's ✕
}) {
  const { t } = useI18n();
  const s = t.spot;
  if (!search.active) return null;
  return (
    <div className={styles.suggest} aria-live="polite">
      <div className={styles.suggestHead}>
        <p className={styles.suggestNote}>
          {search.waiting ? s.searching : search.spots.length === 0 ? s.none : s.suggestions}
        </p>
        {onClose && (
          <button type="button" className={styles.suggestClose} aria-label={s.closeSuggestions} onClick={onClose}>
            ✕
          </button>
        )}
      </div>
      {!search.waiting && search.spots.length > 0 && (
        <>
          {search.spots.map((spot) => (
            <button key={`${spot.name}-${spot.lat}-${spot.lng}`} type="button" onClick={() => onPick(spot)}>
              <PinGlyph />
              <span>
                <b>{spot.name}</b>
                <small>{[spot.kind, spot.area].filter(Boolean).join(" · ")}</small>
              </span>
            </button>
          ))}
        </>
      )}
      {onByHand && (
        <button type="button" className={styles.byHand} onClick={onByHand}>
          <PinGlyph />
          {s.byHand}
        </button>
      )}
    </div>
  );
}

// "Is that the place?" with the place on a small map.
export function SpotConfirm({ spot, onYes, onNo }: { spot: Spot; onYes: () => void; onNo: () => void }) {
  const { t } = useI18n();
  return (
    <div className={styles.confirm}>
      <PlanMap key={`${spot.lat},${spot.lng}`} items={[]} centre={spot} spot={spot} height={130} />
      <div>
        <b>{t.spot.confirm}</b>
        <span>
          {spot.name}
          <small>{[spot.kind, spot.area].filter(Boolean).join(" · ")}</small>
        </span>
        <div className={styles.confirmButtons}>
          <button type="button" className="btn" onClick={onYes}>
            {t.spot.yes}
          </button>
          <button type="button" className={styles.quiet} onClick={onNo}>
            {t.spot.back}
          </button>
        </div>
      </div>
    </div>
  );
}

// A pin by hand on a map of the Trip's city: the map moves under the pin.
export function PinStep({
  start,
  faint,
  title,
  saving,
  onSave,
  onCancel,
}: {
  start: PlanPlace;
  faint: MapItem[];
  title: string;
  saving?: boolean;
  onSave: (at: PlanPlace) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [at, setAt] = useState(start);
  return (
    <div className={styles.pinStep}>
      <h2 className={styles.sheetTitle}>{t.spot.putPin}</h2>
      <p className={styles.pinHint}>
        {title} · {t.spot.pinHint}
      </p>
      <div className={styles.pinMap}>
        <PinMap start={start} faint={faint} onCentre={setAt} />
      </div>
      <div className={styles.confirmButtons}>
        <button type="button" className={styles.quiet} onClick={onCancel}>
          {t.spot.cancel}
        </button>
        <button type="button" className="btn" disabled={saving} onClick={() => onSave(at)}>
          {t.spot.savePin}
        </button>
      </div>
    </div>
  );
}

export function PinGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z" />
      <circle cx="12" cy="10" r="2.2" />
    </svg>
  );
}
