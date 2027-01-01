"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MapLibreMap, Marker, StyleSpecification } from "maplibre-gl";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { dictionary } from "@/i18n/dictionary";
import { useI18n } from "@/i18n/I18n";
import { isLanguage } from "@/plan";
import { setHoverTrip, useHoverTrip } from "./hoverTrip";
import { dropMarker, itemMarker, type MapItem } from "./PlaceMaps";
import styles from "./TripMap.module.css";

export type MapTrip = { id: string; name: string; lat: number; lng: number; colour: string; days?: string[] }; // days: each day's label, for a place added to its plan
export type MapPlace = { name: string; lat: number; lng: number };

// From this zoom (a city) the plans' places show, and a tap is a place, not a town.
export const CITY_ZOOM = 12;
// The plans' places show earlier, as soon as a whole city fills the map.
export const PLACES_ZOOM = 10;

// The map's own places (a café, a church), named close up; see azulejoStyle.
export const POI_LABEL = "poi_label";

// The labels of places on the map that can be tapped to plan a Trip there.
const PLACE_LABELS = ["label_city_capital", "label_city", "label_town", "label_village", "label_other"];

// A map that could not load (no connection, the map's server): its box says
// so instead of staying empty (see globals.css, [data-map-failed]).
export function showMapFailed(box: HTMLElement | null) {
  if (!box) return;
  const lang = document.documentElement.lang;
  box.dataset.mapFailed = dictionary(isLanguage(lang) ? lang : "hr").mapFailed;
}

// OpenFreeMap's light map (free, no key) in the app's colours, with place
// names in Croatian where the map has them, and without the names the
// markers already show.
export async function azulejoStyle(hide: string[]): Promise<StyleSpecification> {
  const style: StyleSpecification = await (await fetch("https://tiles.openfreemap.org/styles/positron")).json();
  const names = ["literal", hide];
  const named = (key: string) => ["in", ["coalesce", ["get", key], ""], names];
  const isShown = ["!", ["any", named("name"), named("name:hr"), named("name:latin"), named("name_en")]];
  for (const layer of style.layers) {
    const paint = ((layer as { paint?: Record<string, unknown> }).paint ??= {});
    if (layer.type === "symbol") {
      const layout = ((layer as { layout?: Record<string, unknown> }).layout ??= {});
      // Road numbers in their shields say nothing on this map (and would
      // take the road's name below): left out.
      if (layer.id.includes("shield")) {
        layout.visibility = "none";
        continue;
      }
      layout["text-field"] = ["coalesce", ["get", "name:hr"], ["get", "name:latin"], ["get", "name"]];
      if (PLACE_LABELS.includes(layer.id)) {
        const own = (layer as { filter?: unknown }).filter;
        (layer as { filter?: unknown }).filter = own ? ["all", own, isShown] : isShown;
      }
      paint["text-color"] = layer.id.startsWith("label_country")
        ? "#1f4e8c"
        : layer.id.startsWith("water_name")
          ? "#3f71b4"
          : "#4b5768";
    } else if (layer.type === "background") paint["background-color"] = "#f6f2e8";
    // Close up a city stays warm and clear: sand buildings with an edge,
    // green parks, blue water, white streets with a warm edge.
    else if (layer.id === "water") paint["fill-color"] = "#bcd5f0";
    else if (layer.id === "waterway") paint["line-color"] = "#a9c7ea";
    else if (layer.id === "park" || layer.id === "landcover_wood") paint["fill-color"] = "#dfe7cb";
    else if (layer.id.startsWith("landcover")) paint["fill-color"] = "#ecebdc";
    else if (layer.id === "landuse_residential") paint["fill-color"] = "#efe7d6";
    else if (layer.id === "building") {
      paint["fill-color"] = "#e8ddc8";
      paint["fill-outline-color"] = "#d8c9ad";
    } else if (layer.id.startsWith("boundary")) paint["line-color"] = "#9cb1d0";
    else if (layer.id.startsWith("railway")) paint["line-color"] = layer.id.endsWith("dashline") ? "#f6f2e8" : "#d3c8b4";
    else if (layer.type === "line" && layer.id.includes("casing")) paint["line-color"] = "#e0d3ba";
    else if (layer.type === "line" && layer.id.startsWith("highway")) paint["line-color"] = "#ffffff";
  }
  // Cafés, sights, shops… (the map's own places, which positron leaves out),
  // close up only: a small dot and the name.
  style.layers.push(
    {
      id: "poi_dot",
      type: "circle",
      source: "openmaptiles",
      "source-layer": "poi",
      minzoom: 15,
      filter: ["has", "name"],
      paint: { "circle-radius": 3, "circle-color": "#b8ad97", "circle-stroke-color": "#ffffff", "circle-stroke-width": 1 },
    },
    {
      id: POI_LABEL,
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "poi",
      minzoom: 15,
      filter: ["has", "name"],
      layout: {
        "text-field": ["coalesce", ["get", "name:hr"], ["get", "name:latin"], ["get", "name"]],
        "text-font": ["Noto Sans Regular"],
        "text-size": 11,
        "text-anchor": "top",
        "text-offset": [0, 0.5],
        "text-max-width": 8,
      },
      paint: { "text-color": "#6b6a63", "text-halo-color": "#f6f2e8", "text-halo-width": 1.2 },
    },
  );
  return style;
}

// Home is a small Valencian orange with its leaf.
const ORANGE =
  '<svg viewBox="0 0 30 30" width="26" height="26" aria-hidden="true"><path d="M15 6.5c1-3.6 5-5.6 9.4-4.6-1.5 3.6-5.2 5.4-9.4 4.6z" fill="#2f6b3a"/><circle cx="15" cy="17" r="10.5" fill="#f28c18" stroke="#fff" stroke-width="2.2"/><circle cx="11.5" cy="13.5" r="2.6" fill="#fff" opacity=".35"/></svg>';

// The Trips on a real map, with the Erasmus Stay's city as home. Tapping the
// map opens it over the whole screen; there, tapping a Trip opens it and
// tapping another place offers a Trip there.
export function TripMap({
  trips,
  home,
  height = 280,
  hint,
  deskHint,
  expandable = true,
  onTrip,
  onPlace,
  items = [],
  onItem,
  onSpot,
  spot = null,
  closeSignal = 0,
  jumps = false,
}: {
  trips: MapTrip[];
  home: MapPlace | null;
  height?: number;
  hint?: string;
  deskHint?: string; // the hint on a computer, where the map is used as it is
  expandable?: boolean;
  onTrip?: (id: string) => void;
  onPlace?: (place: MapPlace) => void;
  items?: MapItem[]; // the plans' places, shown only from a city's zoom
  onItem?: (id: string) => void;
  onSpot?: (at: { lat: number; lng: number; name?: string }) => void; // a tap on a city's map
  spot?: { lat: number; lng: number } | null; // a dropped pin while it is being added
  closeSignal?: number; // raised when something is opened from the map: the full screen goes
  jumps?: boolean; // the Trips as buttons over the map that is used as it is (on a computer), to fly to one
}) {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const lib = useRef<typeof import("maplibre-gl") | null>(null);
  const dropped = useRef<Marker | null>(null);
  const tripPins = useRef(new Map<string, HTMLElement>());
  const startView = useRef<{ center: [number, number]; zoom: number } | null>(null);
  const [jumped, setJumped] = useState<string | null>(null); // the Trip its button flew to
  const [moved, setMoved] = useState(false); // by hand: "Sve na karti" comes
  const jumpBar = useRef<HTMLDivElement>(null);
  const hovered = useHoverTrip();
  const [ready, setReady] = useState(false);
  const openItem = useRef(onItem);
  useEffect(() => {
    openItem.current = onItem;
  });
  const itemsKey = JSON.stringify(items);
  const [full, setFull] = useState(false);
  const fullRef = useRef(false);
  useEffect(() => {
    fullRef.current = full;
  }, [full]);
  // Not found still over the whole screen when coming back to Putovanja.
  useLayoutEffect(() => () => setFull(false), []);
  // Nor over a Trip or a new Trip opened from it, beside it on a computer.
  const pathname = usePathname();
  const [shownAt, setShownAt] = useState(pathname);
  if (shownAt !== pathname) {
    setShownAt(pathname);
    setFull(false);
  }
  // Also when what is opened is the screen already open (same address).
  const [closedAt, setClosedAt] = useState(closeSignal);
  if (closedAt !== closeSignal) {
    setClosedAt(closeSignal);
    setFull(false);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibregl = (await import("maplibre-gl")).default;
      const style = await azulejoStyle([...trips.map((trip) => trip.name), ...(home ? [home.name] : [])]);
      if (cancelled || !box.current || map.current) return;
      const m = new maplibregl.Map({
        container: box.current,
        style,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
        interactive: expandable,
      });
      m.touchZoomRotate.disableRotation();
      // Drawn again whenever its box changes size (over the whole screen and
      // back), so it never stays half drawn.
      const resize = new ResizeObserver(() => m.resize());
      resize.observe(box.current);
      m.once("remove", () => resize.disconnect());
      if (expandable) m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
      map.current = m;

      for (const trip of trips) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = styles.marker;
        el.style.setProperty("--c", trip.colour);
        el.setAttribute("aria-label", trip.name);
        el.innerHTML = `<i></i><b class="${styles.label}">${trip.name.replace(/</g, "&lt;")}</b>`; // a tile in the Trip's colour
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          // The Trip is asked about over the map, which stays as it is.
          if (onTrip) onTrip(trip.id);
          else if (expandable) setFull(true);
        });
        // Pointed at here, its row in the list beside lights up too.
        el.addEventListener("mouseenter", () => setHoverTrip(trip.id));
        el.addEventListener("mouseleave", () => setHoverTrip(null));
        tripPins.current.set(trip.id, el);
        new maplibregl.Marker({ element: el }).setLngLat([trip.lng, trip.lat]).addTo(m);
      }
      // The plans' places (see below) show only close enough to a city.
      m.on("zoom", () => m.getContainer().classList.toggle(styles.nearCity, m.getZoom() >= PLACES_ZOOM));
      m.getContainer().classList.toggle(styles.nearCity, m.getZoom() >= PLACES_ZOOM);
      lib.current = maplibregl;
      setReady(true);

      if (home) {
        const homeEl = document.createElement("span");
        homeEl.className = styles.home;
        homeEl.innerHTML = `${ORANGE}<b class="${styles.label} ${styles.homeLabel}">${home.name.replace(/</g, "&lt;")}</b>`;
        new maplibregl.Marker({ element: homeEl }).setLngLat([home.lng, home.lat]).addTo(m);
      }

      const points = [...trips, ...(home ? [home] : [])];
      if (points.length) {
        const bounds = new maplibregl.LngLatBounds([points[0].lng, points[0].lat], [points[0].lng, points[0].lat]);
        for (const p of points) bounds.extend([p.lng, p.lat]);
        m.fitBounds(bounds, { padding: 48, duration: 0, maxZoom: 8 });
      }
      m.on("movestart", (e) => {
        if ((e as { originalEvent?: Event }).originalEvent) setMoved(true);
      });
      // A wheel or a drag is always the Student's (the map doesn't always say).
      m.on("dragstart", () => setMoved(true));
      m.getCanvasContainer().addEventListener("wheel", () => setMoved(true), { passive: true });
      // Where a Trip's button comes back to, pressed again.
      const c = m.getCenter();
      startView.current = { center: [c.lng, c.lat], zoom: m.getZoom() };

      m.on("click", (e) => {
        if (!expandable) return;
        // A name on the map tapped close to a city: that place, where the map has it.
        const poiAt = () => {
          const { x, y } = e.point;
          const [poi] = m.getLayer(POI_LABEL)
            ? m.queryRenderedFeatures([[x - 12, y - 12], [x + 12, y + 12]], { layers: [POI_LABEL] })
            : [];
          if (poi?.geometry.type !== "Point") return null;
          const props = poi.properties as Record<string, string | undefined>;
          const [lng, lat] = poi.geometry.coordinates;
          return { lat, lng, name: props["name:hr"] ?? props["name:latin"] ?? props.name };
        };
        const close = onSpot && m.getZoom() >= CITY_ZOOM;
        // The small map: a tap opens it over the whole screen; on a computer a
        // name on it close to a city is asked about straight away.
        if (!fullRef.current) {
          const poi = close && window.matchMedia("(min-width: 1024px)").matches ? poiAt() : null;
          return poi && onSpot ? onSpot(poi) : setFull(true);
        }
        if (close && onSpot) return onSpot(poiAt() ?? { lat: e.lngLat.lat, lng: e.lngLat.lng });
        if (!onPlace) return;
        const { x, y } = e.point;
        const [feature] = m.queryRenderedFeatures(
          [
            [x - 14, y - 14],
            [x + 14, y + 14],
          ],
          { layers: PLACE_LABELS.filter((id) => m.getLayer(id)) },
        );
        if (!feature || feature.geometry.type !== "Point") return;
        const props = feature.properties as Record<string, string | undefined>;
        const name = props["name:hr"] ?? props["name:latin"] ?? props.name;
        const [lng, lat] = feature.geometry.coordinates;
        if (name) onPlace({ name, lat, lng });
      });
      // The map's sources as a small (i), not spread over the map at first.
      m.once("load", () => box.current?.querySelector(".maplibregl-compact-show")?.classList.remove("maplibregl-compact-show"));
    })().catch(() => showMapFailed(box.current));
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- built once per screen; the server sends new Trips as a new screen
  }, []);

  // The plans' places, put again when they change, without building the map
  // again (so a place added close to a city doesn't throw the view back).
  useEffect(() => {
    if (!ready || !map.current || !lib.current) return;
    const markers = items.map((item) => {
      const el = itemMarker(item);
      el.classList.add(styles.planPlace);
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        openItem.current?.(item.id);
      });
      return new lib.current!.Marker({ element: el }).setLngLat([item.lng, item.lat]).addTo(map.current!);
    });
    return () => markers.forEach((marker) => marker.remove());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the items by value
  }, [ready, itemsKey]);

  // The dropped pin of a place being added.
  useEffect(() => {
    dropped.current?.remove();
    dropped.current = null;
    if (!spot || !map.current || !lib.current) return;
    dropped.current = new lib.current.Marker({ element: dropMarker(), anchor: "bottom" }).setLngLat([spot.lng, spot.lat]).addTo(map.current);
  }, [spot]);

  // Over the whole screen: Esc closes it.
  useEffect(() => {
    if (!full) return;
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [full]);

  // The Trip pointed at in the list beside (or here) lifts off the map.
  useEffect(() => {
    for (const [id, el] of tripPins.current) el.classList.toggle(styles.lifted, id === hovered);
  }, [hovered, ready]);

  // A Trip's button: the map flies to its city, and pressed again back to
  // where it started, every Trip in view.
  const flyTo = (trip: MapTrip, button: HTMLElement) => {
    const m = map.current;
    if (!m) return;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900;
    if (jumped === trip.id) return showAll();
    setJumped(trip.id);
    m.flyTo({ center: [trip.lng, trip.lat], zoom: Math.max(m.getZoom(), CITY_ZOOM - 0.5), duration, essential: true });
    // Only the row of buttons scrolls, to show the one pressed.
    const bar = jumpBar.current;
    if (bar) bar.scrollTo({ left: Math.max(0, button.offsetLeft - bar.clientWidth / 2 + button.offsetWidth / 2), behavior: "smooth" });
  };
  const showJumps = (full || jumps) && ready && trips.length > 1;
  // Back to where the map started, every Trip in view.
  function showAll() {
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900;
    setJumped(null);
    setMoved(false);
    if (startView.current) map.current?.flyTo({ ...startView.current, duration, essential: true });
  }

  return (
    <div className={full ? `${styles.wrap} ${styles.full} map-full` : styles.wrap} style={full ? undefined : { height }}>
      <div ref={box} className={styles.map} />
      {hint && !full && (
        <span className={styles.hint}>
          <span className="phone-only">{hint}</span>
          {deskHint && <span className="desk-only">{deskHint}</span>}
        </span>
      )}
      {expandable && !full && (
        <button type="button" className={styles.expand} aria-label={t.spot.fullScreen} onClick={() => setFull(true)}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
        </button>
      )}
      {showJumps && (
        <div ref={jumpBar} className={styles.jumps} role="group" aria-label={t.map.jumpTo}>
          {trips.map((trip) => (
            <button
              key={trip.id}
              type="button"
              aria-pressed={jumped === trip.id}
              style={{ "--c": trip.colour } as React.CSSProperties}
              onClick={(e) => flyTo(trip, e.currentTarget)}
              // Pointed at, its pin lifts (as from the list beside).
              onMouseEnter={() => setHoverTrip(trip.id)}
              onMouseLeave={() => setHoverTrip(null)}
              onFocus={() => setHoverTrip(trip.id)}
              onBlur={() => setHoverTrip(null)}
            >
              <i aria-hidden>{jumped === trip.id && "✕"}</i>
              {trip.name}
            </button>
          ))}
        </div>
      )}
      {moved && expandable && (full || jumps) && (
        <button type="button" className={styles.showAll} onClick={showAll}>
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
          {t.map.showAll}
        </button>
      )}
      {full && (
        <button type="button" className={styles.close} onClick={() => setFull(false)}>
          {t.map.close}
          <kbd className="desk-only" aria-hidden>
            Esc
          </kbd>
          <b aria-hidden>✕</b>
        </button>
      )}
    </div>
  );
}
