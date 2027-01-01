"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState, useTransition } from "react";
import { Sheet } from "@/components/CostSheet";
import type { MapItem } from "@/components/PlaceMaps";
import { setHoverTrip, useHoverTrip } from "@/components/hoverTrip";
import { TripMap, type MapPlace, type MapTrip } from "@/components/TripMap";
import { useI18n } from "@/i18n/I18n";
import { tripsNear, type Place, type PlanPlace, type Spot } from "@/plan";
import { addPlanPlace, deletePlanItem, lookHere } from "../putovanje/planActions";
import styles from "./tripsMap.module.css";

type Here = { at: PlanPlace; found: { spots: Spot[]; town: Place | null } | null };
type Added = { id: string; tripId: string; name: string; trip: string };

// The map in Putovanja: every Trip with a place, home in the Erasmus Stay's
// city. Over the whole screen, a Trip opens its sheet and any other city
// offers a new Trip there; close to a city, the plans' places show, and a tap
// anywhere offers that spot for the nearest Trip's plan or a new Trip.
export function TripsMap({
  trips,
  list,
  home,
  items = [],
  part = "all",
  fill = false,
}: {
  part?: "all" | "map" | "list"; // on a computer the map beside, the Trips on the left
  fill?: boolean; // the map as tall as its side
  trips: MapTrip[];
  list: { id: string; name: string; colour: string; dates: string; total: string; placed: boolean }[]; // every Trip
  home: MapPlace | null;
  items?: (MapItem & { tripId: string })[];
}) {
  const { t } = useI18n();
  const m = t.map;
  const router = useRouter();
  const hovered = useHoverTrip();
  const [place, setPlace] = useState<MapPlace | null>(null);
  // Beside the list on a computer: the height of the side under the top bar.
  const [fillHeight, setFillHeight] = useState(() => (typeof window === "undefined" ? 600 : Math.max(360, window.innerHeight - 82)));
  useEffect(() => {
    if (!fill) return;
    const measure = () => setFillHeight(Math.max(360, window.innerHeight - 82));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [fill]);
  const [here, setHere] = useState<Here | null>(null);
  const [added, setAdded] = useState<Added | null>(null);
  // Something opened from the map: its full screen goes, even when what
  // opens is the screen already open beside it or under it.
  const [closeSignal, setCloseSignal] = useState(0);
  const leaveMap = () => setCloseSignal((n) => n + 1);
  // A Trip or a plan's place tapped on the map: asked before it opens.
  const [asking, setAsking] = useState<{ trip: string } | { item: string } | null>(null);
  useLayoutEffect(
    () => () => {
      setPlace(null);
      setHere(null);
      setAsking(null);
    },
    [],
  );
  const newTrip = (p: MapPlace) =>
    `/putovanje/novo?${new URLSearchParams({ mjesto: p.name, lat: p.lat.toFixed(5), lng: p.lng.toFixed(5) })}`;

  // A tap close to a city: what is there (the name tapped on the map first).
  async function look({ name, ...at }: PlanPlace & { name?: string }) {
    setAdded(null);
    setHere({ at, found: null });
    const found = await lookHere(at);
    const tapped: Spot[] = name && !found.spots.some((s) => s.name === name)
      ? [{ name, kind: null, area: null, city: found.town?.name ?? null, ...at }]
      : [];
    setHere((now) => (now && now.at === at ? { at, found: { ...found, spots: [...tapped, ...found.spots] } } : now));
  }

  return (
    <>
      {part !== "list" && (
      <div className={fill ? `${styles.map} ${styles.fill}` : styles.map}>
        {/* Built again when a Trip or its place changes, so a new one shows at
            once; the plans' places follow without that. */}
        <TripMap
          key={JSON.stringify([trips, home])}
          trips={trips}
          home={home}
          hint={m.hint}
          deskHint={m.deskHint}
          onTrip={(id) => setAsking({ trip: id })}
          onPlace={setPlace}
          items={items}
          onItem={(id) => setAsking({ item: id })}
          onSpot={look}
          spot={here?.at ?? null}
          closeSignal={closeSignal}
          height={fill ? fillHeight : undefined}
          jumps={fill}
        />
      </div>
      )}
      {part !== "map" && <p className={styles.note}>{trips.length === 0 ? m.empty : m.placeHint}</p>}

      {/* Every Trip under the map, in its colour; a Trip not on the map yet
          offers adding its place (its screen asks). */}
      {part !== "map" && list.length > 0 && (
        <ul className={styles.list}>
          {list.map((trip) => (
            <li
              key={trip.id}
              data-row
              data-hot={(hovered === trip.id && trip.placed) || undefined}
              onMouseEnter={() => setHoverTrip(trip.id)}
              onMouseLeave={() => setHoverTrip(null)}
            >
              <button type="button" onClick={() => router.push(`/putovanje/${trip.id}`)}>
                <i style={{ backgroundColor: trip.colour }} aria-hidden />
                <span>
                  {trip.name}
                  <small>{trip.dates}</small>
                </span>
                <b className="num">{trip.total}</b>
              </button>
              {!trip.placed && (
                <Link href={`/putovanje/${trip.id}`} className={styles.addPlace}>
                  {m.noPlace} · {m.addPlace} ›
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}

      {place && (
        <Sheet label={place.name} onClose={() => setPlace(null)}>
          <h2 className={styles.placeName}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z" />
              <circle cx="12" cy="10" r="2.2" />
            </svg>
            {place.name}
          </h2>
          <p className={styles.note}>{m.newTripHere(place.name)}</p>
          <Link href={newTrip(place)} className={styles.addTrip} onClick={() => setPlace(null)}>
            {m.addTrip}
          </Link>
        </Sheet>
      )}

      {here && (
        <Sheet label={t.spot.here} onClose={() => setHere(null)}>
          <HereCard
            key={`${here.at.lat},${here.at.lng},${!!here.found}`}
            here={here}
            trips={trips}
            onAdded={(a) => {
              setHere(null);
              setAdded(a);
            }}
            onNewTrip={() => {
              setHere(null);
              leaveMap();
            }}
          />
        </Sheet>
      )}

      {asking && (
        <OpenAsk
          asking={asking}
          list={list}
          items={items}
          onClose={() => setAsking(null)}
          onOpen={() => {
            setAsking(null);
            leaveMap();
          }}
        />
      )}

      {added && (
        <AddedToast
          added={added}
          onGone={() => setAdded(null)}
          onOpen={() => {
            setAdded(null);
            leaveMap();
          }}
        />
      )}
    </>
  );
}

// What is at a tapped spot, with the plan of the nearest Trip (within 40 km)
// one tap away, and a new Trip in that town as the other way.
function HereCard({
  here,
  trips,
  onAdded,
  onNewTrip,
}: {
  here: Here;
  trips: MapTrip[];
  onAdded: (added: Added) => void;
  onNewTrip: () => void;
}) {
  const { t } = useI18n();
  const s = t.spot;
  const spots = here.found?.spots ?? [];
  const town = here.found?.town ?? null;
  const near = tripsNear(trips, here.at);
  const [chosen, setChosen] = useState(0); // a spot, or spots.length for a name of one's own
  const [typed, setTyped] = useState("");
  const [others, setOthers] = useState(false);
  // One Trip near: it is the one. Two or more (twice to Granada): asked which.
  const [tripId, setTripId] = useState(near.length === 1 ? near[0].id : null);
  const [day, setDay] = useState<number | null>(null); // in the chosen Trip's plan
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();
  const own = chosen >= spots.length;
  const spot = own ? null : spots[chosen];
  const name = (spot?.name ?? typed).trim();
  const where = spot ? { lat: spot.lat, lng: spot.lng } : here.at;
  const trip = trips.find((x) => x.id === tripId) ?? null;

  function add(to: MapTrip) {
    startSaving(async () => {
      const id = await addPlanPlace(to.id, { name, kind: "visit", day: to.id === tripId ? day : null, place: where });
      if (id) onAdded({ id, tripId: to.id, name, trip: to.name });
      else setFailed(true);
    });
  }

  if (!here.found) return <p className={styles.note}>{s.looking}</p>;

  const newTripHref = `/putovanje/novo?${new URLSearchParams({
    ...(town ? { mjesto: town.name, lat: town.lat.toFixed(5), lng: town.lng.toFixed(5) } : {}),
    ...(name ? { stavka: name, stavkaLat: where.lat.toFixed(5), stavkaLng: where.lng.toFixed(5) } : {}),
  })}`;

  return (
    <div className={styles.here}>
      <span className={styles.hereLabel}>{s.here}</span>
      {spot ? (
        <>
          <h2 className={styles.placeName}>{spot.name}</h2>
          <p className={styles.note}>
            {[spot.kind, spot.city, near.length === 0 ? s.noTripNear : null].filter(Boolean).join(" · ")}
            {" · "}
            <button type="button" className={styles.inline} onClick={() => setChosen(spots.length)}>
              {s.otherHere} ▾
            </button>
          </p>
        </>
      ) : (
        <>
          <h2 className={styles.placeName}>{spots.length ? s.typeName : s.noName}</h2>
          {spots.length > 0 && (
            <div className={styles.choices}>
              {spots.map((x, i) => (
                <button key={`${x.name}-${i}`} type="button" onClick={() => setChosen(i)}>
                  {x.name}
                  <small>{[x.kind, x.area].filter(Boolean).join(" · ")}</small>
                </button>
              ))}
            </div>
          )}
          <input
            className={styles.nameInput}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={s.namePlaceholder}
            aria-label={s.namePlaceholder}
            autoComplete="off"
          />
        </>
      )}

      {near.length > 1 && <p className={styles.which}>{s.whichTrip}</p>}
      {near.length > 1 && (
        <div className={styles.tripChips} role="radiogroup" aria-label={s.whichTrip}>
          {near.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={x.id === tripId}
              style={{ "--c": x.colour } as React.CSSProperties}
              onClick={() => {
                setTripId(x.id);
                setDay(null);
              }}
            >
              {x.name}
            </button>
          ))}
        </div>
      )}

      {/* Which day of the chosen Trip it goes to, before it is added. */}
      {trip?.days && trip.days.length > 0 && (
        <>
          <p className={styles.which}>{t.plan.day}</p>
          <div className={styles.tripChips} role="radiogroup" aria-label={t.plan.day} style={{ "--c": trip.colour } as React.CSSProperties}>
            {[null, ...trip.days.map((_, i) => i + 1)].map((d) => (
              <button key={d ?? "none"} type="button" role="radio" aria-checked={day === d} onClick={() => setDay(d)}>
                {d ? trip.days![d - 1] : t.plan.noDay}
              </button>
            ))}
          </div>
        </>
      )}

      {failed && (
        <p className={styles.error} role="alert">
          {s.failed}
        </p>
      )}

      {near.length > 1 && !trip ? (
        <>
          <button type="button" className={styles.primary} style={{ "--c": "var(--tile)" } as React.CSSProperties} disabled>
            {s.addToPlan}
          </button>
          <Link href={newTripHref} className={styles.secondary} onClick={onNewTrip}>
            {town ? s.newTripTo(town.name) : s.newTripHere}
          </Link>
        </>
      ) : trip ? (
        <>
          <button type="button" className={styles.primary} style={{ "--c": trip.colour } as React.CSSProperties} disabled={!name || saving} onClick={() => add(trip)}>
            {day && trip.days ? `${s.addTo(trip.name)} · ${trip.days[day - 1]}` : s.addTo(trip.name)}
          </button>
          <Link href={newTripHref} className={styles.secondary} onClick={onNewTrip}>
            {town ? s.newTripTo(town.name) : s.newTripHere}
          </Link>
        </>
      ) : (
        <>
          <Link href={newTripHref} className={styles.addTrip} onClick={onNewTrip}>
            {town ? s.newTripTo(town.name) : s.newTripHere}
          </Link>
          {trips.length > 0 &&
            (others ? (
              <div className={styles.tripChips}>
                {trips.map((x) => (
                  <button key={x.id} type="button" style={{ "--c": x.colour } as React.CSSProperties} disabled={!name || saving} onClick={() => add(x)}>
                    {x.name}
                  </button>
                ))}
              </div>
            ) : (
              <button type="button" className={styles.secondary} onClick={() => setOthers(true)}>
                {s.addToOther}
              </button>
            ))}
        </>
      )}
    </div>
  );
}

// A Trip or a plan's place tapped on the map, from the bottom: what it is and
// the way to open it.
function OpenAsk({
  asking,
  list,
  items,
  onClose,
  onOpen,
}: {
  asking: { trip: string } | { item: string };
  list: { id: string; name: string; colour: string; dates: string; total: string }[];
  items: (MapItem & { tripId: string })[];
  onClose: () => void;
  onOpen: () => void;
}) {
  const { t } = useI18n();
  const pathname = usePathname();
  const item = "item" in asking ? items.find((i) => i.id === asking.item) : undefined;
  const trip = list.find((x) => x.id === ("trip" in asking ? asking.trip : item?.tripId));
  if (!trip) return null;
  const href = item ? `/putovanje/${trip.id}?stavka=${item.id}` : `/putovanje/${trip.id}`;
  return (
    <Sheet label={item?.name ?? trip.name} onClose={onClose}>
      <div className={styles.here} style={{ "--c": trip.colour } as React.CSSProperties}>
        <span className={styles.hereLabel}>
          {item ? `${t.plan.kinds[item.kind]} · ${trip.name}` : trip.dates}
          {item && item.status !== "want" && ` · ${t.plan.statuses[item.status]}`}
        </span>
        <h2 className={styles.placeName}>{item?.name ?? trip.name}</h2>
        {!item && <p className={styles.note}>{trip.total}</p>}
        {/* The Trip already open (beside the map on a computer): its address is
            taken over, not added to the history. */}
        <Link href={href} replace={pathname === `/putovanje/${trip.id}`} className={styles.primary} onClick={onOpen}>
          {item ? t.spot.openInPlan : t.spot.openTrip}
        </Link>
      </div>
    </Sheet>
  );
}

// "Alhambra is in the plan: Granada", with the plan one tap away and a way
// to take it back; it goes by itself after a few seconds.
function AddedToast({ added, onGone, onOpen }: { added: Added; onGone: () => void; onOpen: () => void }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [, startUndo] = useTransition();
  useEffect(() => {
    const id = setTimeout(onGone, 6000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per added place
  }, [added.id]);
  return (
    <div className={styles.toast} role="status">
      <span>{t.spot.added(added.name, added.trip)}</span>
      <span className={styles.toastActions}>
        <Link href={`/putovanje/${added.tripId}?stavka=${added.id}`} replace={pathname === `/putovanje/${added.tripId}`} onClick={onOpen}>
          {t.spot.openPlan}
        </Link>
        <button
          type="button"
          onClick={() =>
            startUndo(async () => {
              await deletePlanItem(added.id, added.tripId);
              onGone();
            })
          }
        >
          {t.spot.undo}
        </button>
      </span>
    </div>
  );
}
