"use client";

import { useEffect, useState } from "react";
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

// A field with its suggestions as a list dropping over what is below (it
// scrolls on its own), shown while the field is in use; tapping elsewhere or
// Escape puts it away, typing brings it back.
export function Combo({ field, children }: { field: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div
      className={styles.combo}
      onFocus={() => setOpen(true)}
      onInput={() => setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(e) => e.key === "Escape" && open && (e.stopPropagation(), setOpen(false))}
    >
      {field}
      {/* Pressing a suggestion keeps the field's focus, so the list stays until the tap lands. */}
      {open && <div onPointerDown={(e) => e.preventDefault()}>{children}</div>}
    </div>
  );
}

// The suggestions under a name, and always the way to a pin by hand.
export function Suggestions({
  search,
  onPick,
  onByHand,
}: {
  search: ReturnType<typeof useNearSearch>;
  onPick: (spot: Spot) => void;
  onByHand: () => void;
}) {
  const { t } = useI18n();
  const s = t.spot;
  if (!search.active) return null;
  return (
    <div className={styles.suggest} aria-live="polite">
      {search.waiting ? (
        <p className={styles.suggestNote}>{s.searching}</p>
      ) : search.spots.length === 0 ? (
        <p className={styles.suggestNote}>{s.none}</p>
      ) : (
        <>
          <p className={styles.suggestNote}>{s.suggestions}</p>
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
      <button type="button" className={styles.byHand} onClick={onByHand}>
        <PinGlyph />
        {s.byHand}
      </button>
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
