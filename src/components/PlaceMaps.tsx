"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/I18n";
import type { PlanKind, PlanPlace, PlanStatus } from "@/plan";
import { azulejoStyle, POI_LABEL, showMapFailed } from "./TripMap";
import styles from "./PlaceMaps.module.css";

// A plan item on a map: a small round pin in its Trip's colour with its kind's
// sign, the same for every item of a kind.
export type MapItem = {
  id: string;
  name: string;
  kind: PlanKind;
  status: PlanStatus;
  colour: string;
} & PlanPlace;

const GLYPHS: Record<PlanKind, string> = {
  visit: '<path d="M12 20s-5-4.7-5-9a5 5 0 0 1 10 0c0 4.3-5 9-5 9z"/><circle cx="12" cy="11" r="1.8"/>',
  eat: '<path d="M8 4v6M6 4v4a2 2 0 0 0 4 0V4M8 10v10M16 4c-1.5 1.3-2.2 3-2.2 5.2S14.7 12 16 12v8"/>',
  try: '<path d="M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6z"/>',
  other: '<circle cx="7" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="17" cy="12" r="1.2"/>',
};

// `order` staggers the pins as they drop onto a map that just opened.
export function itemMarker(item: MapItem, order = 0): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.className = styles.item;
  el.style.setProperty("--c", item.colour);
  el.style.setProperty("--i", String(Math.min(order, 12)));
  el.setAttribute("aria-label", item.name);
  el.innerHTML =
    `<span><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPHS[item.kind]}</svg></span>` +
    `<b aria-hidden="true">${item.name.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</b>`;
  return el;
}

// A dropped pin: a place found or tapped, not in the plan yet.
export function dropMarker(): HTMLSpanElement {
  const el = document.createElement("span");
  el.className = styles.drop;
  el.innerHTML =
    '<svg viewBox="0 0 30 40" width="28" height="37" aria-hidden="true"><path d="M15 39S2 24 2 14.5a13 13 0 0 1 26 0C28 24 15 39 15 39z" fill="var(--ink)" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14.5" r="5" fill="#fff"/></svg>';
  return el;
}

const loadMaplibre = async () => (await import("maplibre-gl")).default;
type Maplibre = Awaited<ReturnType<typeof loadMaplibre>>;

// Starts a map in the app's colours in `box`; null once the screen is gone.
async function startMap(box: HTMLDivElement, centre: PlanPlace, zoom: number) {
  const maplibregl = await loadMaplibre();
  const style = await azulejoStyle([]);
  const map = new maplibregl.Map({
    container: box,
    style,
    center: [centre.lng, centre.lat],
    zoom,
    attributionControl: { compact: true },
    dragRotate: false,
    pitchWithRotate: false,
  });
  map.touchZoomRotate.disableRotation();
  // Zooming with + and − as on any map (with a mouse; a finger pinches),
  // and following its box when it grows.
  if (window.matchMedia("(pointer: fine)").matches)
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
  const resize = new ResizeObserver(() => map.resize());
  resize.observe(box);
  map.once("remove", () => resize.disconnect());
  map.once("load", () => box.querySelector(".maplibregl-compact-show")?.classList.remove("maplibregl-compact-show"));
  return { maplibregl, map };
}

// Calls `onPress` when the map is pressed and held without moving, by a
// finger or the mouse; on a computer a right click does the same. Tells
// whether the click that ends a hold is the hold's (and no tap of its own).
function onLongPress(map: MapLibreMap, onPress: (at: PlanPlace) => void): () => boolean {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let held = false;
  const stop = () => clearTimeout(timer);
  const hold = (at: { lat: number; lng: number }) => {
    stop();
    held = false;
    timer = setTimeout(() => {
      held = true;
      onPress({ lat: at.lat, lng: at.lng });
    }, 550);
  };
  map.on("touchstart", (e) => {
    stop();
    if (e.originalEvent.touches.length === 1) hold(e.lngLat);
  });
  map.on("mousedown", (e) => {
    stop();
    // On the map itself, not on a pin over it.
    if (e.originalEvent.button === 0 && (e.originalEvent.target as Element).tagName === "CANVAS") hold(e.lngLat);
  });
  map.on("touchend", stop);
  map.on("touchcancel", stop);
  map.on("mouseup", stop);
  map.on("movestart", stop);
  map.on("contextmenu", (e) => onPress({ lat: e.lngLat.lat, lng: e.lngLat.lng }));
  return () => {
    const was = held;
    held = false;
    return was;
  };
}

// A Trip's plan on a map of its city: the items with a place, an optional
// dropped pin (a suggestion being looked at), tapping an item, and pressing
// and holding to put a pin by hand. The item pointed at in the plan beside
// it (`hot`) is lifted, and pointing at a pin tells which (`onHover`).
export function PlanMap({
  items,
  centre,
  spot,
  height = 300,
  hot = null,
  focus = null,
  onShowAll,
  onHover,
  onItem,
  onPress,
  onTap,
}: {
  items: MapItem[];
  centre: PlanPlace; // the Trip's place, or home when it has none
  spot?: PlanPlace | null;
  height?: number | string;
  hot?: string | null;
  focus?: string | null; // an item its button flew to; back to all of them when it goes
  onShowAll?: () => void; // "Sve na karti" pressed: no item is flown to any more
  onHover?: (id: string | null) => void;
  onItem?: (id: string) => void;
  onPress?: (at: PlanPlace) => void;
  onTap?: (at: PlanPlace & { name?: string }) => void; // a name on the map, or any spot
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const lib = useRef<Maplibre | null>(null);
  const dropped = useRef<Marker | null>(null);
  const pins = useRef(new Map<string, HTMLElement>());
  const handlers = useRef({ onItem, onPress, onTap, onHover });
  useEffect(() => {
    handlers.current = { onItem, onPress, onTap, onHover };
  });

  useEffect(() => {
    let gone = false;
    (async () => {
      if (!box.current) return;
      const { maplibregl, map: m } = await startMap(box.current, spot ?? centre, 13);
      if (gone) return m.remove();
      map.current = m;
      lib.current = maplibregl;
      items.forEach((item, order) => {
        const el = itemMarker(item, order);
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          handlers.current.onItem?.(item.id);
        });
        el.addEventListener("mouseenter", () => handlers.current.onHover?.(item.id));
        el.addEventListener("mouseleave", () => handlers.current.onHover?.(null));
        pins.current.set(item.id, el);
        new maplibregl.Marker({ element: el }).setLngLat([item.lng, item.lat]).addTo(m);
      });
      liftPin(hotRef.current);
      if (!spot) showAll(0);
      // Moved by hand (not by a button): "Sve na karti" comes, to go back.
      m.on("movestart", (e) => {
        if ((e as { originalEvent?: Event }).originalEvent) setMoved(true);
      });
      // A wheel or a drag is always the Student's (the map doesn't always say).
      m.on("dragstart", () => setMoved(true));
      m.getCanvasContainer().addEventListener("wheel", () => setMoved(true), { passive: true });
      const wasHeld = onLongPress(m, (at) => handlers.current.onPress?.(at));
      m.on("click", (e) => {
        if (wasHeld() || !handlers.current.onTap) return;
        const { x, y } = e.point;
        const [poi] = m.getLayer(POI_LABEL)
          ? m.queryRenderedFeatures([[x - 12, y - 12], [x + 12, y + 12]], { layers: [POI_LABEL] })
          : [];
        if (poi?.geometry.type === "Point") {
          const props = poi.properties as Record<string, string | undefined>;
          const [lng, lat] = poi.geometry.coordinates;
          return handlers.current.onTap({ lat, lng, name: props["name:hr"] ?? props["name:latin"] ?? props.name });
        }
        handlers.current.onTap({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      });
      showSpot(spot ?? null);
    })().catch(() => showMapFailed(box.current));
    return () => {
      gone = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- built once; a changed plan arrives as a new key
  }, []);

  function showSpot(at: PlanPlace | null) {
    dropped.current?.remove();
    dropped.current = null;
    if (!at || !map.current || !lib.current) return;
    dropped.current = new lib.current.Marker({ element: dropMarker(), anchor: "bottom" }).setLngLat([at.lng, at.lat]).addTo(map.current);
    map.current.easeTo({ center: [at.lng, at.lat], zoom: Math.max(map.current.getZoom(), 14), duration: 300 });
  }

  useEffect(() => {
    showSpot(spot ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- follows the spot only
  }, [spot?.lat, spot?.lng]);

  // Every item in view, as the map first opens (and a button pressed again).
  function showAll(duration: number) {
    const m = map.current;
    if (!m || !lib.current || items.length === 0) return;
    if (items.length === 1) return m.flyTo({ center: [items[0].lng, items[0].lat], zoom: 14, duration });
    const bounds = new lib.current.LngLatBounds([items[0].lng, items[0].lat], [items[0].lng, items[0].lat]);
    for (const item of items) bounds.extend([item.lng, item.lat]);
    m.fitBounds(bounds, { padding: 48, duration, maxZoom: 15 });
  }

  const { t } = useI18n();
  const [moved, setMoved] = useState(false);

  const focused = useRef<string | null>(null);
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800;
    const item = items.find((i) => i.id === focus);
    if (item) m.flyTo({ center: [item.lng, item.lat], zoom: Math.max(m.getZoom(), 16), duration, essential: true });
    else if (focused.current) {
      showAll(duration);
      setMoved(false);
    }
    focused.current = item ? item.id : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- follows the button pressed only
  }, [focus]);

  const hotRef = useRef(hot);
  function liftPin(id: string | null) {
    for (const [pinId, el] of pins.current) el.classList.toggle(styles.hot, pinId === id);
  }
  useEffect(() => {
    hotRef.current = hot ?? focus;
    liftPin(hot ?? focus);
  }, [hot, focus]);

  return (
    <div className={styles.frame} style={{ height }}>
      <div ref={box} className={styles.map} style={{ height: "100%" }} />
      {moved && items.length > 0 && (
        <button
          type="button"
          className={styles.showAll}
          onClick={() => {
            setMoved(false);
            showAll(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700);
            onShowAll?.();
          }}
        >
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
          {t.map.showAll}
        </button>
      )}
    </div>
  );
}

// A pin by hand: the pin stays in the middle and the map moves under it, so a
// finger never covers the spot. `onCentre` follows the map.
export function PinMap({
  start,
  zoom = 15,
  faint = [],
  onCentre,
}: {
  start: PlanPlace;
  zoom?: number; // a street (15) for a plan's place, a city (12) for a stay's
  faint?: MapItem[]; // the plan's other places, for bearings
  onCentre: (at: PlanPlace) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const follow = useRef(onCentre);
  useEffect(() => {
    follow.current = onCentre;
  });

  useEffect(() => {
    let gone = false;
    let made: MapLibreMap | null = null;
    (async () => {
      if (!box.current) return;
      const { maplibregl, map } = await startMap(box.current, start, zoom);
      if (gone) return map.remove();
      made = map;
      for (const item of faint) {
        const el = itemMarker(item);
        el.classList.add(styles.faint);
        el.tabIndex = -1;
        new maplibregl.Marker({ element: el }).setLngLat([item.lng, item.lat]).addTo(map);
      }
      map.on("move", () => {
        const c = map.getCenter();
        follow.current({ lat: c.lat, lng: c.lng });
      });
    })().catch(() => showMapFailed(box.current));
    return () => {
      gone = true;
      made?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- built once per pin
  }, []);

  return (
    <div className={styles.pinBox}>
      <div ref={box} className={styles.map} style={{ height: "100%" }} />
      <span className={styles.shadow} aria-hidden />
      <svg className={styles.centrePin} viewBox="0 0 30 40" aria-hidden>
        <path d="M15 39S2 24 2 14.5a13 13 0 0 1 26 0C28 24 15 39 15 39z" stroke="#fff" strokeWidth="2" />
        <circle cx="15" cy="14.5" r="5" fill="#fff" />
      </svg>
    </div>
  );
}
