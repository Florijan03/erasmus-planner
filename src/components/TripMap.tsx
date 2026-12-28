"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MapLibreMap, StyleSpecification } from "maplibre-gl";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/I18n";
import styles from "./TripMap.module.css";

export type MapTrip = { id: string; name: string; lat: number; lng: number; colour: string };
export type MapPlace = { name: string; lat: number; lng: number };

// The labels of places on the map that can be tapped to plan a Trip there.
const PLACE_LABELS = ["label_city_capital", "label_city", "label_town", "label_village", "label_other"];

// OpenFreeMap's light map (free, no key) in the app's colours, with place
// names in Croatian where the map has them, and without the names the
// markers already show.
async function azulejoStyle(hide: string[]): Promise<StyleSpecification> {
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
  expandable = true,
  onTrip,
  onPlace,
}: {
  trips: MapTrip[];
  home: MapPlace | null;
  height?: number;
  hint?: string;
  expandable?: boolean;
  onTrip?: (id: string) => void;
  onPlace?: (place: MapPlace) => void;
}) {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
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
          if (onTrip) {
            // The map steps aside for the Trip opened from it.
            setFull(false);
            onTrip(trip.id);
          } else if (expandable) setFull(true);
        });
        new maplibregl.Marker({ element: el }).setLngLat([trip.lng, trip.lat]).addTo(m);
      }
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
        if (!fullRef.current) return setFull(true);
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
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- built once per screen; the server sends new Trips as a new screen
  }, []);

  // Over the whole screen the map has to measure itself again.
  useEffect(() => {
    const id = setTimeout(() => map.current?.resize(), 60);
    return () => clearTimeout(id);
  }, [full]);

  return (
    <div className={full ? `${styles.wrap} ${styles.full}` : styles.wrap} style={full ? undefined : { height }}>
      <div ref={box} className={styles.map} />
      {hint && !full && <span className={styles.hint}>{hint}</span>}
      {full && (
        <button type="button" className={styles.close} aria-label={t.map.close} onClick={() => setFull(false)}>
          ✕
        </button>
      )}
    </div>
  );
}
