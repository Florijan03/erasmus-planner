"use client";

import { BinIcon, PencilIcon } from "@/components/Icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useLayoutEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { Sheet } from "@/components/CostSheet";
import { useRoomy } from "@/components/Panes";
import { PinMap, PlanMap, type MapItem } from "@/components/PlaceMaps";
import { useI18n } from "@/i18n/I18n";
import {
  BOOKING,
  linkHost,
  nextPlanStatus,
  PLAN_KINDS,
  planGroups,
  type PlanItem,
  type PlanKind,
  type PlanPlace,
  type PlanStatus,
  type Spot,
} from "@/plan";
import { addPlanPlace, deletePlanItem, lookHere, savePlanItem, setPlanPlace, setPlanStatus, type PlanFormState } from "../planActions";
import { Combo, PinGlyph, PinStep, SpotConfirm, Suggestions, useNearSearch } from "./PlacePicking";
import styles from "./plan.module.css";

// Where the plan's places are looked for and shown: round the Trip's place
// (`near`, null without one), or home for a pin by hand.
type Where = { near: PlanPlace | null; home: PlanPlace | null; colour: string };

const VALENCIA: PlanPlace = { lat: 39.4699, lng: -0.3763 };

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

// A Trip's plan by kind. The circle ticks an item off (it moves to the bottom
// of its group, crossed out); the rest of the row opens the item.
export function TripPlan({
  items,
  costIds,
  tripId,
  students,
  adding,
  onAddingChange,
  where,
  initialOpen,
}: {
  items: PlanItem[];
  costIds: string[];
  tripId: string;
  students: Student[];
  adding: boolean;
  onAddingChange: (adding: boolean) => void;
  where: Where;
  initialOpen?: string; // an item opened from the map of every Trip
}) {
  const { t } = useI18n();
  const p = t.plan;
  const [shown, setStatus] = useOptimistic(items, (list, change: { id: string; status: PlanStatus }) =>
    list.map((item) => (item.id === change.id ? { ...item, status: change.status } : item)),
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
  const wide = useWide();
  // Closed when the Student leaves the Trip (e.g. turning an item into a
  // Cost), so it isn't found open on coming back.
  useLayoutEffect(() => () => setOpenId(null), []);
  const opened = shown.find((item) => item.id === openId);
  const done = shown.filter((item) => item.status === "done").length;

  const roomy = useRoomy() && wide;
  const open = (id: string, how?: "edit" | "place") => {
    setOpenId(id);
    setOpenHow(how);
  };
  const mapView = <PlanMapView items={shown} tripId={tripId} where={where} onOpen={(id) => open(id)} />;
  const listView = shown.length === 0 ? (
        <p className={styles.empty}>{p.empty}</p>
      ) : (
        <>
          {planGroups(shown).map((group) => (
            <section key={group.kind} className={styles.group}>
              <h2>
                <span>
                  <Icon>{KIND_ICONS[group.kind]}</Icon>
                  {p.kinds[group.kind]}
                </span>
                <small>
                  {group.done}/{group.total}
                </small>
              </h2>
              <ul className={styles.list}>
                {group.items.map((item) => {
                  const isDone = item.status === "done";
                  return (
                    <li key={item.id} className={isDone ? styles.done : undefined}>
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
                      {item.status === "booked" && <span className={styles.booked}>{p.booked}</span>}
                      {item.status === "to_book" && <span className={styles.toBook}>{p.toBook}</span>}
                      <ItemMenu item={item} tripId={tripId} onOpen={(how) => open(item.id, how)} />
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </>
      );

  function changeStatus(item: PlanItem, status: PlanStatus) {
    startTransition(async () => {
      setStatus({ id: item.id, status });
      await setPlanStatus(item.id, tripId, status);
    });
  }

  return (
    <>
      {shown.length > 0 && (
        <div className={styles.progress}>
          <span aria-hidden>
            <i style={{ width: `${(done / shown.length) * 100}%` }} />
          </span>
          <small>{p.progress(done, shown.length)}</small>
        </div>
      )}
      {/* With the whole width (a computer, the list of Trips put away) the
          plan sits beside its map; else the list or the map, the map there
          even before the first item, to start from a pin. */}
      {roomy ? (
        <div className={styles.split}>
          <div>{listView}</div>
          <div className={styles.splitMap}>{mapView}</div>
        </div>
      ) : (
        <>
          <div className={styles.views} role="group" aria-label={`${t.spot.list} · ${t.spot.map}`}>
            {(["list", "map"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
                {v === "list" ? t.spot.list : t.spot.map}
              </button>
            ))}
          </div>
          {view === "map" ? mapView : listView}
        </>
      )}

      {adding && (
        <Sheet label={p.newTitle} onClose={() => onAddingChange(false)}>
          <h2 className={styles.sheetTitle}>{p.newTitle}</h2>
          <PlanForm tripId={tripId} where={where} faint={mapItems(shown, where.colour)} onDone={() => onAddingChange(false)} />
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
          faint={mapItems(shown.filter((i) => i.id !== opened.id), where.colour)}
          start={openHow}
          onStatus={(status) => changeStatus(opened, status)}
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
  faint = [],
  onDone,
}: {
  tripId: string;
  item?: PlanItem;
  where?: Where;
  faint?: MapItem[];
  onDone: () => void;
}) {
  const { t } = useI18n();
  const p = t.plan;
  const s = t.spot;
  const [kind, setKind] = useState<PlanKind>(item?.kind ?? "visit");
  const [booking, setBooking] = useState<PlanStatus | null>(item && BOOKING.includes(item.status) ? item.status : null);
  const [name, setName] = useState(item?.name ?? "");
  const [place, setPlace] = useState<(PlanPlace & { label?: string }) | null>(null);
  const [looking, setLooking] = useState<Spot | null>(null);
  const [pinning, setPinning] = useState(false);
  const finding = !item && !!where && kind === "visit" && !place && !looking;
  const search = useNearSearch(finding ? name : "", where?.near ?? null);
  const [state, save, saving] = useActionState(savePlanItem, {} as PlanFormState);
  useEffect(() => {
    if (state.saved) onDone();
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
        start={where.near ?? where.home ?? VALENCIA}
        faint={faint}
        title={name.trim() || s.namePlaceholder}
        onCancel={() => setPinning(false)}
        onSave={(at) => {
          setPlace(at);
          setPinning(false);
        }}
      />
    )}
    <form action={save} className={styles.form} hidden={pinning}>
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
  faint,
  start,
  onStatus,
  onClose,
}: {
  item: PlanItem;
  costId: string | null; // the Cost it was turned into, if that is still there
  tripId: string;
  students: Student[];
  where: Where;
  faint: MapItem[];
  start?: "edit" | "place"; // opened from its ⋯ menu straight into editing or its place
  onStatus: (status: PlanStatus) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const p = t.plan;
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
          <PlanForm tripId={tripId} item={item} onDone={onClose} />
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
          <h2 className={styles.sheetTitle}>{item.name}</h2>
          {item.note && (
            <p className={styles.note}>
              <small>{p.note}</small>
              {item.note}
            </p>
          )}
          <ItemPlace
            item={item}
            tripId={tripId}
            where={where}
            faint={faint}
            start={start === "place"}
            onLeave={onClose}
          />
          {item.url && (
            <a href={item.url} target="_blank" rel="noopener noreferrer" className={styles.openLink}>
              <Icon size={15}>{LINK_ICON}</Icon>
              {linkHost(item.url)}
              <span>{p.open} ›</span>
            </a>
          )}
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
          <div className={styles.actions}>
            {costId ? (
              <Link href={`/trosak/${costId}/uredi`} className={styles.primary} onClick={onClose}>
                {p.editCost}
              </Link>
            ) : (
              <Link href={`/trosak/novi?putovanje=${tripId}&stavka=${item.id}`} className={styles.primary} onClick={onClose}>
                {p.toCost}
              </Link>
            )}
            {confirming ? (
              <>
                <button
                  type="button"
                  className={styles.danger}
                  disabled={deleting}
                  onClick={() =>
                    startDeleting(async () => {
                      if (await deletePlanItem(item.id, tripId)) onClose();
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
              <>
                <button type="button" onClick={() => setEditing(true)}>
                  <PencilIcon />
                  {p.edit}
                </button>
                <button type="button" className={styles.danger} onClick={() => setConfirming(true)}>
                  <BinIcon />
                  {p.delete}
                </button>
              </>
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
  onLeave,
}: {
  item: PlanItem;
  tripId: string;
  where: Where;
  faint: MapItem[];
  start?: boolean; // straight into finding its place
  onLeave?: () => void; // a place saved, or finding one cancelled: the sheet goes
}) {
  const { t } = useI18n();
  const s = t.spot;
  const [mode, setMode] = useState<"idle" | "pin" | "search">(start ? (where.near ? "search" : "pin") : "idle");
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
        start={item.place ?? where.near ?? where.home ?? VALENCIA}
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
          <PlanMap key={`${item.place.lat},${item.place.lng}`} items={mapItems([item], where.colour)} centre={item.place} height={140} />
          <div className={styles.placeActions}>
            <button type="button" onClick={() => setMode("pin")}>{s.move}</button>
            {where.near && <button type="button" onClick={() => setMode("search")}>{s.searchAgain}</button>}
            <button type="button" disabled={busy} onClick={() => put(null)}>{s.remove}</button>
          </div>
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
            field={<input className={styles.search} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={s.searchPlaceholder} placeholder={s.searchPlaceholder} autoComplete="off" />}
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
  tripId,
  where,
  onOpen,
}: {
  items: PlanItem[];
  tripId: string;
  where: Where;
  onOpen: (id: string) => void;
}) {
  const { t } = useI18n();
  const s = t.spot;
  const placed = mapItems(items, where.colour);
  const centre = where.near ?? placed[0] ?? where.home ?? VALENCIA;
  const [query, setQuery] = useState("");
  const [looking, setLooking] = useState<Spot | null>(null);
  const [pinning, setPinning] = useState(false);
  const [naming, setNaming] = useState<PlanPlace | null>(null); // a pin put by hand, waiting for its name
  const [full, setFull] = useState(false);
  // Not found still over the whole screen when coming back to the Trip.
  useLayoutEffect(() => () => setFull(false), []);
  const search = useNearSearch(looking ? "" : query, where.near);

  return (
    <div className={styles.mapView}>
      <p className={styles.mapCount}>{s.onMapCount(placed.length, items.length)}</p>
      {where.near && (
        <Combo
          field={<input className={styles.search} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={s.searchPlaceholder} placeholder={s.searchPlaceholder} autoComplete="off" />}
        >
          {(close) => !looking && <Suggestions search={search} onPick={setLooking} onByHand={() => setPinning(true)} onClose={close} />}
        </Combo>
      )}
      <div className={full ? `${styles.mapBox} ${styles.mapFull}` : styles.mapBox}>
        <PlanMap
          key={JSON.stringify(placed)}
          items={placed}
          centre={centre}
          spot={looking ?? naming}
          height={full ? "100%" : 340}
          onItem={onOpen}
          onPress={setNaming}
          onTap={({ name, ...at }) =>
            name ? setLooking({ name, kind: null, area: null, city: null, ...at }) : setNaming(at)
          }
        />
        <button type="button" className={styles.putPin} onClick={() => setPinning(true)}>
          <PinGlyph size={15} />
          {s.putPin}
        </button>
        <button
          type="button"
          className={styles.fullButton}
          aria-label={full ? t.map.close : s.fullScreen}
          aria-pressed={full}
          onClick={() => setFull(!full)}
        >
          {full ? (
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
          )}
        </button>
      </div>
      <p className={styles.mapHint}>{s.tapHint}</p>

      {pinning && (
        <Sheet label={s.putPin} onClose={() => setPinning(false)}>
          {/* The pin and its name in one sheet. */}
          <NewPlace
            tripId={tripId}
            spot={null}
            at={centre}
            pin={{ faint: placed }}
            onDone={() => {
              setPinning(false);
              setQuery("");
            }}
          />
        </Sheet>
      )}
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
            onDone={() => {
              setLooking(null);
              setNaming(null);
              setQuery("");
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
  at: given,
  pin,
  onDone,
}: {
  tripId: string;
  spot: Spot | null;
  at: PlanPlace;
  pin?: { faint: MapItem[] }; // put by hand here: the map to move under the pin
  onDone: () => void;
}) {
  const { t } = useI18n();
  const s = t.spot;
  const [moved, setMoved] = useState(given);
  const at = pin ? moved : given;
  const [name, setName] = useState(spot?.name ?? "");
  const [kind, setKind] = useState<PlanKind>("visit");
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();
  // A pin without a name: the names right there, to take one with a tap.
  const [nearby, setNearby] = useState<Spot[]>([]);
  useEffect(() => {
    if (spot || pin) return;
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
          const id = await addPlanPlace(tripId, { name, kind, place: { lat: at.lat, lng: at.lng } });
          if (id) onDone();
          else setFailed(true);
        });
      }}
    >
      <h2 className={styles.sheetTitle}>{spot ? s.confirm : pin ? s.putPin : s.nameTitle}</h2>
      {pin && (
        <>
          <p className={styles.pinHint}>{s.pinHint}</p>
          <div className={styles.pinMap}>
            <PinMap start={given} faint={pin.faint} onCentre={setMoved} />
          </div>
        </>
      )}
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
      {failed && <p className={styles.error} role="alert">{s.failed}</p>}
      <button type="submit" className={`btn ${styles.submit}`} disabled={saving || !name.trim()}>
        {saving ? t.plan.saving : s.addToPlan}
      </button>
    </form>
  );
}

// ⋯ beside an item: add its place (when it has none), edit it, or delete it
// (asked once more).
function ItemMenu({ item, tripId, onOpen }: { item: PlanItem; tripId: string; onOpen: (how: "edit" | "place") => void }) {
  const { t } = useI18n();
  const p = t.plan;
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false); // opens above when there's no room below on screen
  const [confirming, setConfirming] = useState(false);
  const [deleting, startDeleting] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const choose = (how: "edit" | "place") => {
    setOpen(false);
    onOpen(how);
  };
  return (
    <div ref={box} className={styles.menuBox}>
      <button
        type="button"
        className={styles.menuButton}
        aria-label={p.more(item.name)}
        aria-expanded={open}
        onClick={(e) => {
          // The room under it on screen, less the tab bar of the app on a phone.
          const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--tabbar")) || 0;
          setUp(window.innerHeight - bar - e.currentTarget.getBoundingClientRect().bottom < 170);
          setOpen(!open);
          setConfirming(false);
        }}
      >
        <Icon size={18}>{KIND_ICONS.other}</Icon>
      </button>
      {open && (
        <div className={up ? `${styles.menu} ${styles.menuUp}` : styles.menu} role="menu">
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
          {confirming ? (
            <button
              type="button"
              role="menuitem"
              className={styles.menuDanger}
              disabled={deleting}
              onClick={() =>
                startDeleting(async () => {
                  await deletePlanItem(item.id, tripId);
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
        </div>
      )}
    </div>
  );
}

// Whether the screen is a computer's.
function useWide() {
  return useSyncExternalStore(
    (change) => {
      const query = window.matchMedia("(min-width: 1024px)");
      query.addEventListener("change", change);
      return () => query.removeEventListener("change", change);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => false,
  );
}
