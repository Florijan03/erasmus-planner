"use client";

import { BinIcon, PencilIcon } from "@/components/Icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { type CSSProperties, useActionState, useEffect, useLayoutEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { Sheet } from "@/components/CostSheet";
import { SearchField } from "@/components/SearchField";
import { useTripCost } from "./TripCost";
import { menuTop } from "@/components/menuPlace";
import { useRoomy } from "@/components/Panes";
import { showToast } from "@/components/Toast";
import { PlanMap, type MapItem } from "@/components/PlaceMaps";
import { useI18n } from "@/i18n/I18n";
import {
  BOOKING,
  dayLabel,
  linkHost,
  nextPlanStatus,
  PLAN_KINDS,
  planGroups,
  type PlanItem,
  type PlanDay,
  type PlanKind,
  type PlanPlace,
  type PlanStatus,
  type Spot,
} from "@/plan";
import {
  addPlanPlace,
  deletePlanItem,
  lookHere,
  savePlanItem,
  setPlanDay,
  setPlanPlace,
  setPlanStatus,
  type PlanFormState,
} from "../planActions";
import { Combo, PinGlyph, PinStep, SpotConfirm, Suggestions, useNearSearch } from "./PlacePicking";
import styles from "./plan.module.css";
import { keepOnFailure, sendKeeping } from "@/components/keepOnFailure";

// Where the plan's places are looked for and shown: round the Trip's place
// (`near`, null without one), or home for a pin by hand.
type Where = { near: PlanPlace | null; home: PlanPlace | null; colour: string };

// Only when neither the Trip nor the stay has a place (the stay's city saved
// before it was confirmed, and not found by its name either): somewhere to
// start, in the middle of Europe rather than in one city.
const LAST_RESORT: PlanPlace = { lat: 48.5, lng: 9 };

// The items with a place, as pins.
function mapItems(items: PlanItem[], colour: string): MapItem[] {
  return items.flatMap((item) =>
    item.place ? [{ id: item.id, name: item.name, kind: item.kind, status: item.status, colour, ...item.place }] : [],
  );
}

type Student = { id: string; name: string };

const KIND_ICONS: Record<PlanKind, React.ReactNode> = {
  visit: (
    <>
      <path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z" />
      <circle cx="12" cy="10" r="2.2" />
    </>
  ),
  eat: <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 3c-1.7 1.5-2.5 3.5-2.5 6s1 3 2.5 3v9" />,
  try: (
    <>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M19 17l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
    </>
  ),
  other: (
    <>
      <circle cx="6" cy="12" r="1.3" fill="currentColor" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" />
      <circle cx="18" cy="12" r="1.3" fill="currentColor" />
    </>
  ),
};

function Icon({ children, size = 16 }: { children: React.ReactNode; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

const LINK_ICON = (
  <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
);

// Which part of the plan shows: every day, the items in no day yet, or one day.
type DayPick = "all" | "none" | number;

// A Trip's plan by day, and within a day by kind. The bar of days picks what
// shows (beside Popis · Karta on a phone); the circle ticks an item off (it
// moves to the bottom of its group, crossed out); the rest of the row opens
// the item, and its ⋯ moves it to another day.
export function TripPlan({
  items,
  costIds,
  tripId,
  students,
  adding,
  onAddingChange,
  where,
  initialOpen,
  leftOut,
  days,
}: {
  items: PlanItem[];
  costIds: string[];
  tripId: string;
  students: Student[];
  adding: boolean;
  onAddingChange: (adding: boolean) => void;
  where: Where;
  initialOpen?: string; // an item opened from the map of every Trip
  leftOut?: string; // items new dates left without a day ("id:day,…")
  days: PlanDay[];
}) {
  const { lang, t } = useI18n();
  const p = t.plan;
  const [shown, change] = useOptimistic(items, (list, c: { id: string; patch: Partial<PlanItem> }) =>
    list.map((item) => (item.id === c.id ? { ...item, ...c.patch } : item)),
  );
  const [, startTransition] = useTransition();
  const [openId, setOpenId] = useState<string | null>(null);
  const [openHow, setOpenHow] = useState<"edit" | "place" | undefined>(undefined); // from an item's ⋯ menu
  // An item asked for in the address (?stavka=, from a map) opens, also when
  // this Trip is already open; the address then forgets it, so the same link
  // opens it again next time.
  const router = useRouter();
  const [asked, setAsked] = useState<string | undefined>(undefined);
  if (initialOpen !== asked) {
    setAsked(initialOpen);
    if (initialOpen) setOpenId(initialOpen);
  }
  useEffect(() => {
    if (initialOpen) router.replace(`${window.location.pathname}?prikaz=plan`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per asked item
  }, [initialOpen]);
  const [view, setView] = useState<"list" | "map">("list");
  const [pick, setPick] = useState<DayPick>(leftOut ? "none" : "all");
  // New dates left some items without a day: their notice, with "Bez dana" open.
  const [notice, setNotice] = useState(leftOut);
  const [noticeFor, setNoticeFor] = useState(leftOut);
  if (leftOut !== noticeFor) {
    setNoticeFor(leftOut);
    setNotice(leftOut);
    if (leftOut) setPick("none");
  }
  const moved = (notice ?? "").split(",").flatMap((pair) => {
    const [id, day] = pair.split(":");
    const item = shown.find((i) => i.id === id);
    return item ? [{ item, from: Number(day) }] : [];
  });
  const [pulse, setPulse] = useState<DayPick | null>(null);
  // With a mouse an item is dragged onto another day (its part of the plan,
  // or its chip in the bar of days); ⋯ → Premjesti does the same anywhere.
  const canDrag = useCanDrag();
  const [dragged, setDragged] = useState<string | null>(null);
  const [dropOn, setDropOn] = useState<DayPick | null>(null);
  const dropTarget = (day: number | null) =>
    !dragged
      ? {}
      : {
          onDragOver: (e: React.DragEvent) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            setDropOn(day ?? "none");
          },
          onDragLeave: () => setDropOn(null),
          onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            const item = shown.find((i) => i.id === dragged);
            setDragged(null);
            setDropOn(null);
            if (item) moveTo(item, day);
          },
        };
  const wide = useWide();
  // Closed when the Student leaves the Trip (e.g. turning an item into a
  // Cost), so it isn't found open on coming back.
  useLayoutEffect(() => () => setOpenId(null), []);
  const opened = shown.find((item) => item.id === openId);
  const label = (day: number | null) => (day ? dayLabel(days[day - 1] ?? { day, date: null }, lang) : p.noDay);
  const inPick = (item: PlanItem) =>
    pick === "all" || (pick === "none" ? !item.day : item.day === pick);

  // The plan and its map side by side: on a wide computer screen, or with
  // the list of Trips put away.
  const listAway = useRoomy();
  const wideScreen = useMedia("(min-width: 1280px)");
  const roomy = (listAway || wideScreen) && wide;
  // Beside the plan, the map can be put away (Sakrij kartu), the plan then
  // taking the width; kept on this computer.
  const [mapBeside, setMapBeside] = useStoredFlag("karta-uz-plan", true);
  const sideMap = roomy && mapBeside;
  // The item pointed at in the plan, lifted on the map beside it, and back.
  const [hot, setHot] = useState<string | null>(null);
  const open = (id: string, how?: "edit" | "place") => {
    setOpenId(id);
    setOpenHow(how);
  };

  // The bar of days stays at the top while the plan scrolls; picking a day
  // brings the plan's start back under it.
  const top = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = top.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting), {
      root: el.closest(".pane-main"),
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const bar = chips.current;
    const on = bar?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!bar || !on) return;
    const left = on.getBoundingClientRect().left - bar.getBoundingClientRect().left + bar.scrollLeft;
    if (left < bar.scrollLeft + 8 || left + on.offsetWidth > bar.scrollLeft + bar.clientWidth - 24)
      bar.scrollTo({ left: Math.max(0, left - bar.clientWidth / 2 + on.offsetWidth / 2), behavior: "smooth" });
  }, [pick]);
  function choose(next: DayPick) {
    setPick(next);
    if (stuck) top.current?.scrollIntoView({ block: "start" });
  }

  // Moved at once and saved behind. The note comes once it is saved, with
  // the way back to the day it was on; if it isn't saved, the item goes back
  // and the note says so, with a way to try again.
  function moveTo(item: PlanItem, day: number | null, undo = true) {
    const from = item.day ?? null;
    if (from === day) return;
    setPulse(day ?? "none");
    startTransition(async () => {
      change({ id: item.id, patch: { day } });
      const saved = await setPlanDay(item.id, tripId, day).catch(() => false);
      if (!saved) notSaved(item.name, () => moveTo(item, day, undo));
      else if (undo)
        showToast({
          text: p.movedTo(item.name, label(day)),
          action: { label: t.toast.undo, run: () => moveTo({ ...item, day }, from, false) },
        });
    });
  }

  function changeStatus(item: PlanItem, status: PlanStatus) {
    startTransition(async () => {
      change({ id: item.id, patch: { status } });
      const saved = await setPlanStatus(item.id, tripId, status).catch(() => false);
      if (!saved) notSaved(item.name, () => changeStatus(item, status));
    });
  }

  const notSaved = (name: string, retry: () => void) =>
    showToast({ text: t.toast.notSaved(name), action: { label: t.failed.retry, run: retry } });

  function closeNotice() {
    setNotice(undefined);
    router.replace(`${window.location.pathname}?prikaz=plan`, { scroll: false });
  }

  // A day's items by kind; under a day's heading (every day shown) the day
  // has the count of what is done, so its kinds don't.
  const groups = (list: PlanItem[], counted = true) =>
    planGroups(list).map((group) => (
      <section key={group.kind} className={styles.group}>
        <h2>
          <span>
            <Icon>{KIND_ICONS[group.kind]}</Icon>
            {p.kinds[group.kind]}
          </span>
          {counted && (
            <small>
              {group.done}/{group.total}
            </small>
          )}
        </h2>
        <ul className={styles.list}>
          {group.items.map((item) => {
            const isDone = item.status === "done";
            return (
              <li
                key={item.id}
                className={[isDone ? styles.done : "", dragged === item.id ? styles.dragged : ""].join(" ")}
                data-row
                data-hot={hot === item.id || undefined}
                onMouseEnter={sideMap && item.place ? () => setHot(item.id) : undefined}
                onMouseLeave={sideMap && item.place ? () => setHot(null) : undefined}
                draggable={canDrag}
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", item.name);
                  e.dataTransfer.effectAllowed = "move";
                  setDragged(item.id);
                }}
                onDragEnd={() => {
                  setDragged(null);
                  setDropOn(null);
                }}
              >
                <button
                  type="button"
                  className={styles.tick}
                  aria-pressed={isDone}
                  aria-label={isDone ? p.markUndone(item.name) : p.markDone(item.name)}
                  onClick={() => changeStatus(item, nextPlanStatus(item.status))}
                >
                  {isDone && (
                    <Icon size={14}>
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </Icon>
                  )}
                </button>
                <button type="button" className={styles.item} onClick={() => open(item.id)}>
                  <b>{item.name}</b>
                  {item.url && (
                    <span className={styles.host}>
                      <Icon size={13}>{LINK_ICON}</Icon>
                      {linkHost(item.url)}
                    </span>
                  )}
                </button>
                {/* Its booking on the right, beside ⋯, as a small coloured tag. */}
                {item.status === "to_book" && (
                  <span className={`${styles.tag} ${styles.tagToBook}`}>
                    <span className={styles.tagLong}>{p.statuses.to_book}</span>
                    <span className={styles.tagShort}>{p.toBookShort}</span>
                  </span>
                )}
                {item.status === "booked" && <span className={`${styles.tag} ${styles.tagBooked}`}>✓ {p.statuses.booked}</span>}
                <ItemMenu
                  item={item}
                  tripId={tripId}
                  days={days.map((d) => ({ day: d.day, label: label(d.day) }))}
                  onOpen={(how) => open(item.id, how)}
                  onMove={(day) => moveTo(item, day)}
                />
              </li>
            );
          })}
        </ul>
      </section>
    ));

  const ofDay = (day: number | null) => shown.filter((item) => (item.day ?? null) === day);
  const listView =
    shown.length === 0 ? (
      <p className={styles.empty}>{p.empty}</p>
    ) : pick === "all" ? (
      // Every day one under the other, what is in no day at the end.
      [...days.map((d) => d.day), null].map((day) => {
        const list = ofDay(day);
        return (
          <section
            key={day ?? "none"}
            className={dropOn === (day ?? "none") ? `${styles.dayPart} ${styles.dropOn}` : styles.dayPart}
            {...dropTarget(day)}
          >
            <h2 className={day ? styles.dayHead : `${styles.dayHead} ${styles.dayHeadNone}`}>
              <span>{label(day)}</span>
              {list.length > 0 && (
                <small>
                  {list.filter((i) => i.status === "done").length}/{list.length}
                </small>
              )}
            </h2>
            {list.length > 0 ? groups(list, false) : <p className={styles.dayEmpty}>{day ? p.dayEmptyShort : p.noDayEmptyShort}</p>}
          </section>
        );
      })
    ) : shown.some(inPick) ? (
      groups(shown.filter(inPick))
    ) : (
      <p className={styles.dayEmptyBig}>
        {pick === "none" ? (
          p.noDayEmpty
        ) : (
          <>
            {p.dayEmpty}
            <br />
            {p.dayEmptyHint}
          </>
        )}
      </p>
    );

  const alert = !!notice && moved.some(({ item }) => !item.day);
  const bar = (
    <div className={styles.chips} ref={chips} role="group" aria-label={p.days}>
      {(["all", "none", ...days.map((d) => d.day)] as DayPick[]).map((d) => (
        <button
          key={d}
          type="button"
          aria-pressed={pick === d}
          className={[
            d === "none" ? styles.chipNone : "",
            d === "none" && alert ? styles.chipAlert : "",
            pulse === d ? styles.chipPulse : "",
            d !== "all" && dropOn === d ? styles.dropOn : "",
          ].join(" ")}
          onAnimationEnd={() => setPulse(null)}
          onClick={() => choose(d)}
          {...(d !== "all" && dropTarget(d === "none" ? null : d))}
        >
          {d === "all" ? p.allDays : label(d === "none" ? null : d)}
        </button>
      ))}
    </div>
  );
  const pickedDay = typeof pick === "number" ? pick : null;
  const mapView = (
    <PlanMapView
      items={shown}
      pick={pick}
      empty={pick !== "all" && !shown.some((i) => inPick(i) && i.place)}
      day={pickedDay}
      days={days}
      tripId={tripId}
      where={where}
      beside={sideMap}
      hot={hot}
      onHover={setHot}
      onOpen={(id) => open(id)}
      onAdded={(day) => showToast({ text: p.addedTo(label(day)) })}
    />
  );
  // How much is done is on the Plan tab itself (see TripTabs).
  return (
    <>
      {/* With the whole width (a computer, the list of Trips put away) the
          plan is on the left and its map down the right; else the list or
          the map, the map there even before the first item, to start from a pin. */}
      <div ref={top} className={styles.stripTop} />
      <div className={stuck ? `${styles.strip} ${styles.stuck}` : styles.strip}>
        {/* The days, then the map as one button (unless it is beside the
            plan) and on a computer "Dodaj u plan", at the end of their row. */}
        <div className={styles.stripRow}>
          {bar}
          {!roomy && (
            <button
              type="button"
              className={styles.mapToggle}
              aria-pressed={view === "map"}
              aria-label={t.spot.map}
              title={t.spot.map}
              onClick={() => {
                setView(view === "map" ? "list" : "map");
                // The map whole on the screen, under the row of days.
                if (view === "list") top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
              }}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
                <path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z" />
                <path d="M9 4v13.5M15 6.5V20" />
              </svg>
            </button>
          )}
          {roomy && (
            <button
              type="button"
              className={styles.mapBesideToggle}
              aria-pressed={mapBeside}
              aria-label={mapBeside ? t.map.hideBeside : t.map.showBeside}
              title={mapBeside ? t.map.hideBeside : t.map.showBeside}
              onClick={() => setMapBeside(!mapBeside)}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
                <path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z" />
                <path d="M9 4v13.5M15 6.5V20" />
              </svg>
            </button>
          )}
          {wide && (
            <button type="button" className={`btn ${styles.deskAddButton}`} onClick={() => onAddingChange(true)}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
              {p.add}
            </button>
          )}
        </div>
      </div>
      {notice && moved.length > 0 && (
        <div className={styles.leftOut} role="status">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5M12 8v.01" />
          </svg>
          <p>
            {p.leftOut(
              days.length,
              moved.map(({ item }) => item.name),
              [...new Set(moved.map(({ from }) => from))],
            )}
          </p>
          <button type="button" aria-label={t.close} onClick={closeNotice}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      )}
      {sideMap ? (
        <>
          {listView}
          <div className={styles.beside}>
            <div className={styles.besideMap}>{mapView}</div>
          </div>
        </>
      ) : roomy ? (
        listView
      ) : (
        // The map comes up from below in place of the list, and the list
        // settles back in place of the map.
        <div key={view} className={view === "map" ? styles.mapIn : styles.listIn}>
          {view === "map" ? mapView : listView}
        </div>
      )}

      {adding && (
        <Sheet label={p.newTitle} onClose={() => onAddingChange(false)}>
          <h2 className={styles.sheetTitle}>{p.newTitle}</h2>
          <PlanForm
            tripId={tripId}
            where={where}
            days={days}
            day={pickedDay}
            faint={mapItems(shown, where.colour)}
            onDone={(day) => {
              onAddingChange(false);
              showToast({ text: p.addedTo(label(day)) });
              setPulse(day ?? "none");
            }}
          />
        </Sheet>
      )}

      {opened && (
        <ItemSheet
          key={opened.id}
          item={opened}
          costId={opened.costId && costIds.includes(opened.costId) ? opened.costId : null}
          tripId={tripId}
          students={students}
          where={where}
          days={days}
          faint={mapItems(shown.filter((i) => i.id !== opened.id), where.colour)}
          start={openHow}
          onStatus={(status) => changeStatus(opened, status)}
          onDay={(day) => moveTo(opened, day)}
          onSaved={(day) => {
            if ((opened.day ?? null) !== day) {
              showToast({ text: p.movedTo(opened.name, label(day)) });
              setPulse(day ?? "none");
            }
          }}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  );
}

// The kind as four buttons with icons, the name, a link and a note.
// A new item of kind Posjetiti offers places near the Trip as its name is
// typed; picking one (and confirming it) or a pin by hand puts it on the map.
function PlanForm({
  tripId,
  item,
  where,
  days,
  day: startDay = null,
  faint = [],
  onDone,
}: {
  tripId: string;
  item?: PlanItem;
  where?: Where;
  days: PlanDay[];
  day?: number | null; // a new item goes in the day being looked at
  faint?: MapItem[];
  onDone: (day: number | null) => void;
}) {
  const { lang, t } = useI18n();
  const p = t.plan;
  const s = t.spot;
  const [kind, setKind] = useState<PlanKind>(item?.kind ?? "visit");
  const [booking, setBooking] = useState<PlanStatus | null>(item && BOOKING.includes(item.status) ? item.status : null);
  const [name, setName] = useState(item?.name ?? "");
  const [place, setPlace] = useState<(PlanPlace & { label?: string }) | null>(null);
  const [looking, setLooking] = useState<Spot | null>(null);
  const [pinning, setPinning] = useState(false);
  const [day, setDay] = useState<number | null>(item ? (item.day ?? null) : startDay);
  const finding = !item && !!where && kind === "visit" && !place && !looking;
  const search = useNearSearch(finding ? name : "", where?.near ?? null);
  const [state, save, saving] = useActionState(keepOnFailure(savePlanItem, { error: "save" } as PlanFormState), {} as PlanFormState);
  useEffect(() => {
    if (state.saved) onDone(day);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per save
  }, [state.saved]);

  function pick(spot: Spot) {
    // Typing the start of its name takes its whole name; a name of one's own stays.
    if (spot.name.toLowerCase().startsWith(name.trim().toLowerCase())) setName(spot.name);
    setPlace({ lat: spot.lat, lng: spot.lng, label: spot.name });
    setLooking(null);
  }

  return (
    <>
    {pinning && where && (
      <PinStep
        start={where.near ?? where.home ?? LAST_RESORT}
        faint={faint}
        title={name.trim() || s.namePlaceholder}
        onCancel={() => setPinning(false)}
        onSave={(at) => {
          setPlace(at);
          setPinning(false);
        }}
      />
    )}
    <form onSubmit={sendKeeping(save)} className={styles.form} hidden={pinning}>
      <input type="hidden" name="tripId" value={tripId} />
      {item && <input type="hidden" name="id" value={item.id} />}
      {!item && (
        <>
          <input type="hidden" name="placeLat" value={place?.lat ?? ""} />
          <input type="hidden" name="placeLng" value={place?.lng ?? ""} />
        </>
      )}
      <fieldset className={styles.kinds}>
        <legend className="sr-only">{p.kind}</legend>
        {PLAN_KINDS.map((k) => (
          <label key={k}>
            <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
            <span>
              <Icon size={18}>{KIND_ICONS[k]}</Icon>
              {p.kinds[k]}
            </span>
          </label>
        ))}
      </fieldset>
      <Combo
        field={
          <input
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={p.namePlaceholder}
            aria-label={p.name}
            required
            autoComplete="off"
          />
        }
      >
        {(close) =>
          finding && where.near && <Suggestions search={search} onPick={setLooking} onByHand={() => setPinning(true)} onClose={close} />
        }
      </Combo>
      {finding && !where.near && name.trim().length >= 3 && (
        <div className={styles.suggest}>
          <p className={styles.suggestNote}>{s.noTripPlace}</p>
          <button type="button" className={styles.byHand} onClick={() => setPinning(true)}>
            <PinGlyph />
            {s.putPin}
          </button>
        </div>
      )}
      {looking && <SpotConfirm spot={looking} onYes={() => pick(looking)} onNo={() => setLooking(null)} />}
      {place && (
        <p className={styles.placed}>
          <PinGlyph />
          <span>{place.label ?? s.placeTitle}</span>
          <button type="button" onClick={() => setPlace(null)}>
            {s.change}
          </button>
        </p>
      )}
      <input name="url" defaultValue={item?.url ?? ""} placeholder={p.linkPlaceholder} aria-label={p.link} inputMode="url" autoComplete="off" />
      <textarea name="note" defaultValue={item?.note ?? ""} placeholder={p.notePlaceholder} aria-label={p.note} rows={2} />
      <DayPicker
        days={days}
        value={day}
        onChange={setDay}
        hint={item ? p.dayHintEdit : p.dayHintNew}
        label={(d) => (d ? dayLabel(days[d - 1], lang) : p.noDay)}
      />
      <input type="hidden" name="day" value={day ?? ""} />
      {/* To book or booked, or neither; a done item stays done unless one is picked. */}
      <input type="hidden" name="status" value={booking ?? (item?.status === "done" ? "done" : "want")} />
      <div className={styles.booking} role="group" aria-label={p.booking}>
        {BOOKING.map((status) => (
          <button key={status} type="button" aria-pressed={booking === status} onClick={() => setBooking(booking === status ? null : status)}>
            {p.statuses[status]}
          </button>
        ))}
      </div>
      {state.error && (
        <p className={styles.error} role="alert">
          {p.errors[state.error]}
        </p>
      )}
      <button type="submit" className={`btn ${styles.submit}`} disabled={saving}>
        {saving ? p.saving : item ? p.save : p.add}
      </button>
    </form>
    </>
  );
}

// One item: its kind and who added it, its note and link, its status, and
// turning it into a Trip Cost, or editing the Cost it already became.
function ItemSheet({
  item,
  costId,
  tripId,
  students,
  where,
  days,
  faint,
  start,
  onStatus,
  onDay,
  onSaved,
  onClose,
}: {
  item: PlanItem;
  costId: string | null; // the Cost it was turned into, if that is still there
  tripId: string;
  students: Student[];
  where: Where;
  days: PlanDay[];
  faint: MapItem[];
  start?: "edit" | "place"; // opened from its ⋯ menu straight into editing or its place
  onStatus: (status: PlanStatus) => void;
  onDay: (day: number | null) => void; // moved to another day, there and then
  onSaved: (day: number | null) => void; // edited, with the day it is in now
  onClose: () => void;
}) {
  const { lang, t } = useI18n();
  const p = t.plan;
  const openCost = useTripCost();
  const [editing, setEditing] = useState(start === "edit");
  const [confirming, setConfirming] = useState(false);
  const [deleting, startDeleting] = useTransition();
  const author = students.find((s) => s.id === item.createdBy)?.name;

  return (
    <Sheet label={item.name} onClose={onClose}>
      {editing ? (
        <>
          <h2 className={styles.sheetTitle}>{p.editTitle}</h2>
          {/* Saved: the sheet goes. */}
          <PlanForm
            tripId={tripId}
            item={item}
            days={days}
            onDone={(day) => {
              onSaved(day);
              onClose();
            }}
          />
        </>
      ) : (
        <>
          <span className={styles.kindLine}>
            <span className={styles.kindIcon} aria-hidden>
              <Icon>{KIND_ICONS[item.kind]}</Icon>
            </span>
            {p.kinds[item.kind]}
            {author && ` · ${author}`}
          </span>
          {/* What changes on the go first (status, day), then what it is
              (note, link, place), then the one thing to do with it. */}
          <div className={styles.itemHead}>
            <h2 className={styles.sheetTitle}>{item.name}</h2>
            {!confirming && (
              <button type="button" className={styles.editButton} onClick={() => setEditing(true)}>
                <PencilIcon />
                {p.edit}
              </button>
            )}
          </div>
          <div className={styles.statuses} role="radiogroup" aria-label={p.status}>
            {([...BOOKING, "done"] as const).map((status) => (
              <button
                key={status}
                type="button"
                role="radio"
                aria-checked={item.status === status}
                onClick={() => onStatus(item.status === status ? "want" : status)}
              >
                {p.statuses[status]}
              </button>
            ))}
          </div>
          <DayPicker
            days={days}
            value={item.day ?? null}
            onChange={onDay}
            label={(d) => (d ? dayLabel(days[d - 1], lang) : p.noDay)}
          />
          {item.note && (
            <p className={styles.note}>
              <small>{p.note}</small>
              {item.note}
            </p>
          )}
          {item.url && (
            <a href={item.url} target="_blank" rel="noopener noreferrer" className={styles.openLink}>
              <Icon size={15}>{LINK_ICON}</Icon>
              {linkHost(item.url)}
              <span>{p.open} ›</span>
            </a>
          )}
          <ItemPlace
            item={item}
            tripId={tripId}
            where={where}
            faint={faint}
            start={start === "place"}
            compact
            onLeave={onClose}
          />
          <div className={styles.actions}>
            {costId ? (
              <Link href={`/trosak/${costId}/uredi`} className={styles.primary} onClick={onClose}>
                <span className={styles.euro} aria-hidden>€</span>
                {p.editCost}
              </Link>
            ) : (
              // Over the Trip, as its other new Costs (see TripCost).
              <button
                type="button"
                className={styles.primary}
                onClick={() => {
                  onClose();
                  openCost.openFor(item);
                }}
              >
                <span className={styles.euro} aria-hidden>€</span>
                {p.toCost}
              </button>
            )}
            {confirming ? (
              <>
                <button
                  type="button"
                  className={styles.danger}
                  disabled={deleting}
                  onClick={() =>
                    startDeleting(async () => {
                      if (await deletePlanItem(item.id, tripId).catch(() => false)) onClose();
                      else showToast({ text: t.toast.notSaved(item.name) });
                    })
                  }
                >
                  {p.deleteYes}
                </button>
                <button type="button" onClick={() => setConfirming(false)}>
                  {p.cancel}
                </button>
              </>
            ) : (
              <button type="button" className={styles.deleteQuiet} onClick={() => setConfirming(true)}>
                {p.deleteItem}
              </button>
            )}
          </div>
        </>
      )}
    </Sheet>
  );
}

// Where an item is on the map: moved by hand, searched again or taken off;
// without a place, found by its name or put there by hand.
function ItemPlace({
  item,
  tripId,
  where,
  faint,
  start = false,
  compact = false,
  onLeave,
}: {
  item: PlanItem;
  tripId: string;
  where: Where;
  faint: MapItem[];
  start?: boolean; // straight into finding its place
  compact?: boolean; // a small map, its actions behind "Mjesto ›" (the item's sheet)
  onLeave?: () => void; // a place saved, or finding one cancelled: the sheet goes
}) {
  const { t } = useI18n();
  const s = t.spot;
  const [mode, setMode] = useState<"idle" | "pin" | "search">(start ? (where.near ? "search" : "pin") : "idle");
  const [showActions, setShowActions] = useState(!compact);
  const [query, setQuery] = useState(item.name);
  const [looking, setLooking] = useState<Spot | null>(null);
  const [busy, startBusy] = useTransition();
  const search = useNearSearch(mode === "search" && !looking ? query : "", where.near);
  const put = (place: PlanPlace | null) =>
    startBusy(async () => {
      await setPlanPlace(item.id, tripId, place);
      setLooking(null);
      if (onLeave) onLeave();
      else setMode("idle");
    });
  const cancel = () => (onLeave ? onLeave() : setMode("idle"));

  if (mode === "pin") {
    return (
      <PinStep
        start={item.place ?? where.near ?? where.home ?? LAST_RESORT}
        faint={faint}
        title={item.name}
        saving={busy}
        onCancel={cancel}
        onSave={put}
      />
    );
  }

  return (
    <div className={styles.itemPlace}>
      {item.place && mode === "idle" && (
        <>
          <div className={compact ? styles.mapCompact : undefined}>
            <PlanMap key={`${item.place.lat},${item.place.lng}`} items={mapItems([item], where.colour)} centre={item.place} height={compact ? 110 : 140} />
            {compact && (
              <button type="button" className={styles.placeToggle} aria-expanded={showActions} onClick={() => setShowActions(!showActions)}>
                {s.place} {showActions ? "‹" : "›"}
              </button>
            )}
          </div>
          {showActions && (
            <div className={styles.placeActions}>
              <button type="button" onClick={() => setMode("pin")}>{s.move}</button>
              {where.near && <button type="button" onClick={() => setMode("search")}>{s.searchAgain}</button>}
              <button type="button" disabled={busy} onClick={() => put(null)}>{s.remove}</button>
            </div>
          )}
        </>
      )}
      {!item.place && mode === "idle" && (
        <div className={styles.placeActions}>
          {where.near && <button type="button" onClick={() => setMode("search")}><PinGlyph size={14} />{s.searchAgain}</button>}
          <button type="button" onClick={() => setMode("pin")}><PinGlyph size={14} />{s.putPin}</button>
        </div>
      )}
      {mode === "search" && (
        <>
          <Combo
            field={<SearchField type="search" className={styles.search} value={query} onValue={setQuery} aria-label={s.searchPlaceholder} placeholder={s.searchPlaceholder} autoComplete="off" />}
          >
            {(close) => !looking && <Suggestions search={search} onPick={setLooking} onByHand={() => setMode("pin")} onClose={close} />}
          </Combo>
          {looking && <SpotConfirm spot={looking} onYes={() => put(looking)} onNo={() => setLooking(null)} />}
          <button type="button" className={styles.quiet} onClick={cancel}>{s.cancel}</button>
        </>
      )}
    </div>
  );
}

// The plan on a map of the Trip's city: search by name, put a pin with the
// button or by pressing and holding the map, and open an item from its pin.
function PlanMapView({
  items,
  pick,
  empty,
  day,
  days,
  tripId,
  where,
  beside,
  hot,
  onHover,
  onOpen,
  onAdded,
}: {
  items: PlanItem[];
  pick: DayPick; // every day, no day, or one day
  empty: boolean; // the day picked has no places
  day: number | null; // the day being looked at: where a place added here goes, unless another is picked
  days: PlanDay[];
  tripId: string;
  where: Where;
  beside: boolean; // down the right of a computer's screen, beside the plan
  hot: string | null; // the item pointed at in the plan
  onHover: (id: string | null) => void;
  onOpen: (id: string) => void;
  onAdded: (day: number | null) => void;
}) {
  const { t } = useI18n();
  const s = t.spot;
  const placed = mapItems(
    items.filter((item) => pick === "all" || (pick === "none" ? !item.day : item.day === pick)),
    where.colour,
  );
  const centre = where.near ?? placed[0] ?? where.home ?? LAST_RESORT;
  const [query, setQuery] = useState("");
  const [looking, setLooking] = useState<Spot | null>(null);
  const [naming, setNaming] = useState<PlanPlace | null>(null); // a spot pressed on the map, waiting for its name
  const [full, setFull] = useState(false);
  // Not found still over the whole screen when coming back to the Trip.
  useLayoutEffect(() => () => setFull(false), []);
  useEffect(() => {
    if (!full) return;
    const escape = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("[role=dialog]") && setFull(false);
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [full]);
  const search = useNearSearch(looking ? "" : query, where.near);
  // On the big map (over the whole screen, or beside the plan) the places as
  // buttons along the bottom: one flies the map to it, pressed again back out.
  const [picked, setPicked] = useState<string | null>(null);
  const focus = placed.some((i) => i.id === picked) ? picked : null;
  const jumpBar = useRef<HTMLDivElement>(null);
  const jumpTo = (id: string, button: HTMLElement) => {
    setPicked(focus === id ? null : id);
    const bar = jumpBar.current;
    if (bar && focus !== id)
      bar.scrollTo({ left: Math.max(0, button.offsetLeft - bar.clientWidth / 2 + button.offsetWidth / 2), behavior: "smooth" });
  };


  return (
    <div className={beside ? `${styles.mapView} ${styles.mapBeside}` : styles.mapView}>
      {where.near && (
        <div className={beside ? styles.besideSearch : undefined}>
          <Combo
            field={<SearchField type="search" className={styles.search} value={query} onValue={setQuery} aria-label={s.searchPlaceholder} placeholder={s.searchPlaceholder} autoComplete="off" />}
          >
            {(close) => !looking && <Suggestions search={search} onPick={setLooking} onClose={close} />}
          </Combo>
        </div>
      )}
      {/* What to do, over the map on a phone (on a computer the map says it
          as it is pointed at). */}
      {!beside && <p className={styles.mapHint}>{empty ? t.plan.mapDayEmpty : s.tapHint}</p>}
      <div className={full ? `${styles.mapBox} ${styles.mapFull}` : styles.mapBox}>
        <PlanMap
          key={JSON.stringify(placed.map((i) => [i.id, i.name, i.kind, i.lat, i.lng]))}
          items={placed}
          centre={centre}
          spot={looking ?? naming}
          height={full || beside ? "100%" : "clamp(340px, 58vh, 520px)"}
          hot={hot}
          focus={focus}
          onShowAll={() => setPicked(null)}
          onHover={onHover}
          onItem={onOpen}
          onPress={setNaming}
          onTap={({ name, ...at }) =>
            name ? setLooking({ name, kind: null, area: null, city: null, ...at }) : setNaming(at)
          }
        />
        {(full || beside) && placed.length > 1 && (
          <div ref={jumpBar} className={styles.placeJumps} role="group" aria-label={t.plan.jumpTo}>
            {placed.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={focus === item.id}
                onClick={(e) => jumpTo(item.id, e.currentTarget)}
                onMouseEnter={() => onHover(item.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(item.id)}
                onBlur={() => onHover(null)}
              >
                <i aria-hidden>
                  {focus === item.id ? (
                    <Icon size={13}>
                      <path d="M6 6l12 12M18 6L6 18" />
                    </Icon>
                  ) : (
                    <Icon size={13}>{KIND_ICONS[item.kind]}</Icon>
                  )}
                </i>
                {item.name}
              </button>
            ))}
          </div>
        )}
        {full ? (
          // Says what it does; Esc does the same (as on the map of Putovanja).
          <button type="button" className={styles.closeMap} onClick={() => setFull(false)}>
            {t.map.close}
            <kbd className="desk-only" aria-hidden>
              Esc
            </kbd>
            <b aria-hidden>✕</b>
          </button>
        ) : (
          <button type="button" className={styles.fullButton} aria-label={s.fullScreen} onClick={() => setFull(true)}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
          </button>
        )}
      </div>

      {(looking || naming) && (
        <Sheet
          label={s.nameTitle}
          onClose={() => {
            setLooking(null);
            setNaming(null);
          }}
        >
          <NewPlace
            tripId={tripId}
            spot={looking}
            at={(looking ?? naming)!}
            day={day}
            days={days}
            onDone={(to) => {
              setLooking(null);
              setNaming(null);
              setQuery("");
              onAdded(to);
            }}
          />
        </Sheet>
      )}
    </div>
  );
}

// Naming a place found or pinned on the plan's map, and adding it to the plan.
function NewPlace({
  tripId,
  spot,
  at,
  day: startDay,
  days,
  onDone,
}: {
  tripId: string;
  spot: Spot | null;
  at: PlanPlace;
  day: number | null; // the day being looked at, picked to start with
  days: PlanDay[];
  onDone: (day: number | null) => void;
}) {
  const { lang, t } = useI18n();
  const s = t.spot;
  const [day, setDay] = useState(startDay);
  const label = (d: number | null) => (d ? dayLabel(days[d - 1] ?? { day: d, date: null }, lang) : t.plan.noDay);
  const [name, setName] = useState(spot?.name ?? "");
  const [kind, setKind] = useState<PlanKind>("visit");
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();
  // A pin without a name: the names right there, to take one with a tap.
  const [nearby, setNearby] = useState<Spot[]>([]);
  useEffect(() => {
    if (spot) return;
    let gone = false;
    lookHere(at).then(({ spots }) => !gone && setNearby(spots.slice(0, 3)));
    return () => {
      gone = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per pin
  }, []);
  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        startSaving(async () => {
          const id = await addPlanPlace(tripId, { name, kind, day, place: { lat: at.lat, lng: at.lng } });
          if (id) onDone(day);
          else setFailed(true);
        });
      }}
    >
      <h2 className={styles.sheetTitle}>{spot ? s.confirm : s.nameTitle}</h2>
      {spot && <p className={styles.pinHint}>{[spot.kind, spot.area].filter(Boolean).join(" · ")}</p>}
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={s.namePlaceholder} aria-label={s.namePlaceholder} required autoComplete="off" />
      {nearby.length > 0 && (
        <div className={styles.nearby}>
          {nearby.map((x) => (
            <button key={`${x.name}-${x.lat}`} type="button" aria-pressed={name === x.name} onClick={() => setName(x.name)}>
              {x.name}
            </button>
          ))}
        </div>
      )}
      <fieldset className={styles.kinds}>
        <legend className="sr-only">{t.plan.kind}</legend>
        {PLAN_KINDS.map((k) => (
          <label key={k}>
            <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
            <span>
              <Icon size={18}>{KIND_ICONS[k]}</Icon>
              {t.plan.kinds[k]}
            </span>
          </label>
        ))}
      </fieldset>
      {days.length > 0 && <DayPicker days={days} value={day} onChange={setDay} label={label} />}
      {failed && <p className={styles.error} role="alert">{s.failed}</p>}
      <button type="submit" className={`btn ${styles.submit}`} disabled={saving || !name.trim()}>
        {saving ? t.plan.saving : days.length > 0 ? s.addToPlanOn(label(day)) : s.addToPlan}
      </button>
    </form>
  );
}

// ⋯ beside an item: add its place (when it has none), edit it, move it to
// another day (a list of the days in the same menu), or delete it (asked
// once more).
function ItemMenu({
  item,
  tripId,
  days,
  onOpen,
  onMove,
}: {
  item: PlanItem;
  tripId: string;
  days: { day: number; label: string }[];
  onOpen: (how: "edit" | "place") => void;
  onMove: (day: number | null) => void;
}) {
  const { t } = useI18n();
  const p = t.plan;
  const [open, setOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const [at, setAt] = useState<MenuAt | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, startDeleting] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!box.current?.contains(target) && !menu.current?.contains(target)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  // The menu is drawn on top of the whole page (over the bar of days, the
  // tab bar, everything) under its ⋯, or over it when there's no room below;
  // it follows the ⋯ as the page scrolls.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      if (button.current && menu.current && box.current) setAt(menuAt(button.current, menu.current, box.current));
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, moving, confirming]);
  const choose = (how: "edit" | "place") => {
    setOpen(false);
    onOpen(how);
  };
  const tick = (
    <span className={styles.menuCheck}>
      <Icon size={16}>
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </Icon>
    </span>
  );
  const dayChoices = (
    <>
      {days.map((d) => (
        <button
          key={d.day}
          type="button"
          role="menuitemradio"
          aria-checked={item.day === d.day}
          className={item.day === d.day ? styles.menuCurrent : undefined}
          onClick={() => {
            setOpen(false);
            onMove(d.day);
          }}
        >
          <span className={styles.menuDot} aria-hidden />
          {d.label}
          {item.day === d.day && tick}
        </button>
      ))}
      <span className={styles.menuRule} aria-hidden />
      <button
        type="button"
        role="menuitemradio"
        aria-checked={!item.day}
        className={!item.day ? styles.menuCurrent : undefined}
        onClick={() => {
          setOpen(false);
          onMove(null);
        }}
      >
        <span className={`${styles.menuDot} ${styles.menuDotNone}`} aria-hidden />
        {p.noDay}
        {!item.day && tick}
      </button>
    </>
  );
  // A short Trip's days are right in the menu: one tap to move.
  const daysInMenu = days.length <= SHORT_TRIP_DAYS;
  return (
    <div ref={box} className={styles.menuBox}>
      <button
        ref={button}
        type="button"
        className={styles.menuButton}
        aria-label={p.more(item.name)}
        aria-expanded={open}
        onClick={() => {
          setAt(null);
          setOpen(!open);
          setMoving(false);
          setConfirming(false);
        }}
      >
        <Icon size={18}>{KIND_ICONS.other}</Icon>
      </button>
      {open &&
        createPortal(
          <div ref={menu} className={styles.menu} style={menuStyle(at)} role="menu" aria-label={moving ? p.moveTitle : undefined}>
            {moving ? (
              <>
                <button type="button" className={styles.menuHead} onClick={() => setMoving(false)}>
                  <Icon size={18}>
                    <path d="M15 5l-7 7 7 7" />
                  </Icon>
                  {p.moveTitle}
                </button>
                {dayChoices}
              </>
            ) : (
              <>
                {!item.place && (
                  <button type="button" role="menuitem" onClick={() => choose("place")}>
                    <PinGlyph size={15} />
                    {t.spot.addLocation}
                  </button>
                )}
                <button type="button" role="menuitem" onClick={() => choose("edit")}>
                  <PencilIcon />
                  {p.edit}
                </button>
                {daysInMenu ? (
                  <>
                    <span className={styles.menuRule} aria-hidden />
                    <span className={styles.menuLabel}>{p.moveTitle}</span>
                    {dayChoices}
                    <span className={styles.menuRule} aria-hidden />
                  </>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMoving(true);
                      setConfirming(false);
                    }}
                  >
                    <Icon size={18}>
                      <rect x="3" y="5" width="18" height="15" rx="2" />
                      <path d="M3 10h18M8 3v4M16 3v4M10 15h5M13 13l2 2-2 2" />
                    </Icon>
                    {p.move}
                    <span className={styles.menuChevron} aria-hidden>
                      <Icon size={16}>
                        <path d="M9 5l7 7-7 7" />
                      </Icon>
                    </span>
                  </button>
                )}
                {confirming ? (
                  <button
                    type="button"
                    role="menuitem"
                    className={styles.menuDanger}
                    disabled={deleting}
                    onClick={() =>
                      startDeleting(async () => {
                        if (!(await deletePlanItem(item.id, tripId).catch(() => false)))
                          showToast({ text: t.toast.notSaved(item.name) });
                        setOpen(false);
                      })
                    }
                  >
                    <BinIcon />
                    {p.deleteYes}
                  </button>
                ) : (
                  <button type="button" role="menuitem" className={styles.menuDanger} onClick={() => setConfirming(true)}>
                    <BinIcon />
                    {p.delete}
                  </button>
                )}
              </>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}

type MenuAt = { top: number; left: number; colour: string };

// Where a ⋯ menu goes on screen (see menuTop), never under the tab bar.
function menuAt(button: HTMLElement, menu: HTMLElement, box: HTMLElement): MenuAt {
  const root = document.documentElement;
  const bar = parseFloat(getComputedStyle(root).getPropertyValue("--tabbar")) || 0;
  const b = button.getBoundingClientRect();
  const top = menuTop(b, menu.scrollHeight, window.innerHeight - bar - 8);
  // Out of the Trip's screen, so it takes the Trip's colour along.
  const colour = getComputedStyle(box).getPropertyValue("--tile").trim();
  // Its right edge on the ⋯'s, kept on screen.
  const left = Math.max(8, b.right - menu.offsetWidth);
  return { top, left, colour };
}

function menuStyle(at: MenuAt | null): CSSProperties {
  // Unseen until placed, which happens before it is painted.
  if (!at) return { visibility: "hidden", top: 0, left: 0 };
  return { top: `max(calc(env(safe-area-inset-top) + 8px), ${at.top}px)`, left: at.left, "--tile": at.colour } as CSSProperties;
}

// The days as a row of buttons, "Bez dana" first: an item's day.
function DayPicker({
  days,
  value,
  onChange,
  hint,
  label,
}: {
  days: PlanDay[];
  value: number | null;
  onChange: (day: number | null) => void;
  hint?: string;
  label: (day: number | null) => string;
}) {
  const { t } = useI18n();
  return (
    <div className={styles.dayField}>
      <p className={styles.dayFieldLabel}>
        {t.plan.day}
        {hint && <small>{hint}</small>}
      </p>
      <div className={styles.dayRow} role="radiogroup" aria-label={t.plan.day}>
        {[null, ...days.map((d) => d.day)].map((d) => (
          <button
            key={d ?? "none"}
            type="button"
            role="radio"
            aria-checked={value === d}
            className={d === null ? styles.dayRowNone : undefined}
            onClick={() => onChange(d)}
          >
            {label(d)}
          </button>
        ))}
      </div>
    </div>
  );
}

// Up to this many days, a plan item's ⋯ lists them itself.
const SHORT_TRIP_DAYS = 4;

// A yes or no kept on this computer (localStorage), the same in every tab.
function useStoredFlag(key: string, start: boolean): [boolean, (next: boolean) => void] {
  const value = useSyncExternalStore(
    (change) => {
      window.addEventListener("storage", change);
      window.addEventListener(`flag:${key}`, change);
      return () => {
        window.removeEventListener("storage", change);
        window.removeEventListener(`flag:${key}`, change);
      };
    },
    () => {
      try {
        const v = localStorage.getItem(key);
        return v === null ? start : v === "1";
      } catch {
        return start;
      }
    },
    () => start,
  );
  const set = (next: boolean) => {
    try {
      localStorage.setItem(key, next ? "1" : "0");
    } catch {}
    window.dispatchEvent(new Event(`flag:${key}`));
  };
  return [value, set];
}

function useMedia(media: string) {
  return useSyncExternalStore(
    (change) => {
      const query = window.matchMedia(media);
      query.addEventListener("change", change);
      return () => query.removeEventListener("change", change);
    },
    () => window.matchMedia(media).matches,
    () => false,
  );
}

// Whether the screen is a computer's.
function useWide() {
  return useMedia("(min-width: 1024px)");
}

// Whether items can be dragged to another day: with a mouse or trackpad.
function useCanDrag() {
  return useMedia("(pointer: fine)");
}
