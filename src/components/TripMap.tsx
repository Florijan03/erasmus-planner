"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MapLibreMap, Marker, StyleSpecification } from "maplibre-gl";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { dictionary } from "@/i18n/dictionary";
import { useI18n } from "@/i18n/I18n";
import { isLanguage } from "@/plan";
import { dropMarker, itemMarker, type MapItem } from "./PlaceMaps";
import styles from "./TripMap.module.css";

export type MapTrip = { id: string; name: string; lat: number; lng: number; colour: string };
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
    else if (layer.id === "water") paint["fill-color"] = "#cbdcf1";
    else if (layer.id === "waterway") paint["line-color"] = "#cbdcf1";
    else if (layer.id === "park" || layer.id.startsWith("landcover")) paint["fill-color"] = "#ecebdc";
    else if (layer.id === "landuse_residential") paint["fill-color"] = "#efe9dc";
    else if (layer.id.startsWith("boundary")) paint["line-color"] = "#9cb1d0";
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
}) {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const lib = useRef<typeof import("maplibre-gl") | null>(null);
  const dropped = useRef<Marker | null>(null);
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

  // Over the whole screen the map has to measure itself again.
  useEffect(() => {
    const id = setTimeout(() => map.current?.resize(), 60);
    return () => clearTimeout(id);
  }, [full]);

  return (
    <div className={full ? `${styles.wrap} ${styles.full}` : styles.wrap} style={full ? undefined : { height }}>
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
      {full && (
        <button type="button" className={styles.close} aria-label={t.map.close} onClick={() => setFull(false)}>
          ✕
        </button>
      )}
    </div>
  );
}
