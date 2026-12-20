import { installZoom, viewHistory } from "./navigation";
import { useSatellite } from "./TimeLayers";
import { Console } from "./Engineering";
import React, { useEffect, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  ArrowLeft,
  ArrowRight,
  Layers,
  TrainFront,
  Plane,
  Anchor,
  Zap,
  Plus,
  Minus,
  Crosshair,
  Globe2,
  Landmark,
  X,
  Ruler,
  Undo2,
  ChevronDown,
  Check,
} from "lucide-react";
import countries from "./map/world.json";
import states from "./map/states.json";
import rivers from "./map/water.json";
import lakes from "./map/lakes.json";
import { image } from "./photos";
import relief from "./map/relief.webp";
import { networks, mountNetworks } from "./networks";
import { categories, colors, phases } from "./projects";
import { translate as t } from "./i18n";

function Road() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.35"
      strokeLinecap="round"
    >
      <path d="M7.5 3 2 21M16.5 3 22 21M12 3v2m0 4v4m0 4v4" />
    </svg>
  );
}
function Bridge() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 17h22M6 4v16M18 4v16M1 13q4-1 5-7 6 13 12 0 1 6 5 7M10 12v5m4-5v5" />
    </svg>
  );
}
export const icons = [TrainFront, Road, Bridge, Zap, Plane, Anchor, Landmark];
const labels = [
  [22.9, 79.8, "INTIA", "nation"],
  [29.5, 67.1, "PAKISTAN", "country"],
  [28.4, 83.8, "NEPAL", "country"],
  [31.9, 93.1, "KIINA", "country"],
  [27.39, 90.55, "BHUTAN", "small"],
  [23.75, 90.58, "BANGLADESH", "small"],
  [20.7, 96.3, "MYANMAR", "country"],
  [7.06, 80.8, "SRI LANKA", "small"],
  [16.3, 67.2, "Arabianmeri", "sea"],
  [14.9, 87.6, "Bengalinlahti", "sea"],
  [28.55, 77.1, "New Delhi", "capital west"],
  [19.08, 72.88, "Mumbai", "city west"],
  [12.96, 77.58, "Bengaluru", "city west"],
  [13.08, 80.27, "Chennai", "city east"],
  [17.4, 78.48, "Hyderabad", "city east"],
  [22.57, 88.36, "Kolkata", "city west"],
  [23.03, 72.57, "Ahmedabad", "city west"],
  [26.91, 75.79, "Jaipur", "city west"],
  [26.84, 80.95, "Lucknow", "city east"],
  [21.15, 79.09, "Nagpur", "city east"],
  [25.59, 85.14, "Patna", "city east"],
  [26.16, 91.74, "Guwahati", "city west"],
  [20.3, 85.83, "Bhubaneswar", "city east"],
  [34.09, 74.8, "Srinagar", "city west"],
  [30.73, 76.78, "Chandigarh", "city east"],
  [23.25, 77.4, "Bhopal", "city west", 5.2],
  [15.48, 73.83, "Panaji", "city west", 5.1],
  [9.94, 76.26, "Kochi", "city west", 5.1],
  [18.52, 73.86, "Pune", "city east", 5.2],
  [11.01, 76.95, "Coimbatore", "city east", 5.5],
  [21.17, 72.83, "Surat", "city west", 5.5],
  [21.25, 81.63, "Raipur", "city east", 5.3],
  [23.36, 85.32, "Ranchi", "city east", 5.4],
  [26.3, 73.03, "Jodhpur", "city west", 5.4],
  [25.31, 82.97, "Varanasi", "city east", 5.5],
  [23.7, 90.4, "Dhaka", "city east", 5.7],
  [27.72, 85.32, "Kathmandu", "city east", 5.6],
  [16.5, 80.65, "Vijayawada", "city east", 5.7],
  [17.7, 83.3, "Visakhapatnam", "city east", 5.5],
];
const regions = new Intl.DisplayNames("fi", { type: "region" });
const bounds = [
  [-85.05112878, -180],
  [85.05112878, 180],
];
function world(map) {
  map.invalidateSize();
  const { x, y } = map.getSize();
  map.setView([0, 0], Math.max(0, Math.log2(Math.min(x / 256, y / 256))), {
    animate: false,
  });
}
function basemap(map, initialLanguage = "fi") {
  const local = L.layerGroup();
  for (const [name, level] of [
    ["hillshade", 340],
    ["geography", 350],
  ]) {
    const pane = map.createPane(name);
    pane.style.zIndex = level;
    pane.style.pointerEvents = "none";
  }
  const renderer = L.canvas({ pane: "geography", padding: 0.3 });
  L.imageOverlay(relief, bounds, {
    pane: "hillshade",
    className: "relief",
  }).addTo(local);
  const geo = (data, style) =>
    L.geoJSON(data, { renderer, interactive: false, style }).addTo(local);
  geo(countries, (f) => ({
    color: "#969b90",
    weight: 1,
    fillColor: f.properties.india ? "#fcf9ef" : "#e9ede3",
    fillOpacity: f.properties.india ? 0.04 : 0.38,
  }));
  const india = L.geoJSON(
    countries.filter((c) => c.properties.india),
    {
      interactive: false,
      renderer,
      style: { fill: false, color: "#465c68", weight: 2.1, opacity: 0.88 },
    },
  ).addTo(local);
  geo(lakes, { fillColor: "#add7e7", fillOpacity: 1, stroke: false });
  geo(rivers, { color: "#94cce3", weight: 1, opacity: 0.8 });

  const borders = geo(states, {
    color: "#a29c8c",
    weight: 1.05,
    dashArray: "4 2",
    opacity: 0.8,
  });
  const names = L.layerGroup().addTo(local);
  let locale, entries, lastZoom;
  function labelMap(next) {
    const requested =
      typeof next === "string" ? next : locale || initialLanguage;

    const z = map.getZoom();
    if (locale === requested && lastZoom === z) return;
    lastZoom = z;
    india.setStyle({ opacity: z > 8 ? 0 : 0.88, weight: z < 3 ? 1.4 : 2.1 });
    if (locale !== requested) {
      names.clearLayers();
      locale = requested;
      const regionNames =
        locale === "fi"
          ? regions
          : new Intl.DisplayNames(locale, { type: "region" });
      const translatedWorld = countries.flatMap(
        ({ properties: { code, x, y, rank } }) =>
          /^[A-Z]{2}$/.test(code) &&
          !["IN", "PK", "NP", "CN", "BT", "BD", "MM", "LK"].includes(code)
            ? [
                [
                  y,
                  x,
                  regionNames.of(code).toUpperCase(),
                  "small",
                  Math.max(1.6, 6 - Math.log2(Math.max(1, rank)) / 2),
                ],
              ]
            : [],
      );
      entries = [...labels, ...translatedWorld].map(
        ([lat, lon, sourceName, cls, min = 0]) => {
          const code = {
            INTIA: "IN",
            PAKISTAN: "PK",
            NEPAL: "NP",
            KIINA: "CN",
            BHUTAN: "BT",
            BANGLADESH: "BD",
            MYANMAR: "MM",
            "SRI LANKA": "LK",
          }[sourceName];
          const name = code
            ? regionNames.of(code).toLocaleUpperCase(locale)
            : t(sourceName, locale);
          const marker = L.marker([lat, lon], {
            interactive: false,
            keyboard: false,
            zIndexOffset: -5000,
            icon: L.divIcon({
              className: "map-label " + cls,
              iconSize: [0, 0],
              html: "<span>" + name + "</span>",
            }),
          });
          return { marker, cls, min, half: name.length * 3.9 + 5 };
        },
      );
    }
    const used = [];
    for (const { marker, cls, min, half } of entries) {
      let show =
        z >= (min || 3.6) &&
        (z <= 6.2 || cls.includes("city") || cls.includes("capital"));
      if (show) {
        const { x, y } = map.project(marker.getLatLng());
        if (
          min &&
          cls === "small" &&
          used.some(
            ([px, py, w]) =>
              Math.abs(x - px) < half + w && Math.abs(y - py) < 20,
          )
        )
          show = false;
        else used.push([x, y, half]);
      }
      if (show && !names.hasLayer(marker)) names.addLayer(marker);
      if (!show && names.hasLayer(marker)) names.removeLayer(marker);
    }
  }
  labelMap();
  map.on("zoomend", labelMap);
  const streets = L.tileLayer(
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
      maxZoom: 18,
      noWrap: true,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    },
  );
  return { local, streets, borders, names, labelMap };
}
function home(map) {
  map.invalidateSize();
  const size = map.getSize();
  const zoom = Math.log2(
    Math.min((size.y - 52) / 0.084, (size.x - 54) / 0.086) / 256,
  );
  map.setView(
    [21.75, 81.85],
    Math.max(3.6, Number.isFinite(zoom) ? zoom : 4.7),
    { animate: false },
  );
}

const spiral = Array.from({ length: 220 }, (_, n) => {
  const radius = Math.sqrt(n + 1) * 6;
  return L.point(Math.cos(n * 2.4) * radius, Math.sin(n * 2.4) * radius);
});

function separate(map, projects) {
  // Index the occupied pixels by cell. Each candidate only needs nine cells.
  const grid = new Map();
  return projects.map((p) => {
    const point = map.latLngToLayerPoint(p.point);
    let loc = point;
    for (let n = 0; ; n++) {
      const col = Math.floor(loc.x / 24),
        row = Math.floor(loc.y / 24);
      let taken = false;
      for (let x = col - 1; x <= col + 1 && !taken; x++)
        for (let y = row - 1; y <= row + 1 && !taken; y++)
          taken = grid
            .get(x * 1e7 + y)
            ?.some((u) => (u.x - loc.x) ** 2 + (u.y - loc.y) ** 2 < 576);
      if (!taken || n === spiral.length) {
        const key = col * 1e7 + row;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(loc);
        break;
      }
      loc = point.add(spiral[n]);
    }
    return [
      p,
      loc === point ? p.point : map.layerPointToLatLng(loc),
      loc !== point,
    ];
  });
}

export const coords = ([lat, lng]) =>
  Math.abs(lat).toFixed(4) +
  (lat < 0 ? "° S   " : "° N   ") +
  Math.abs(lng).toFixed(4) +
  (lng < 0 ? "° W" : "° E");
export const km = (meters) =>
  (meters / 1000).toLocaleString(document.documentElement.lang, {
    maximumFractionDigits: 2,
  }) + " km";
export const distance = (a, b) => L.latLng(a).distanceTo(b);

const pins = new Map();
function pin(p) {
  if (pins.has(p.category)) return pins.get(p.category);
  const Icon = icons[p.category];
  const icon = L.divIcon({
    className: "project-pin",
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: renderToStaticMarkup(
      <span style={{ background: colors[p.category] }}>
        <Icon aria-hidden="true" />
      </span>,
    ),
  });
  pins.set(p.category, icon);
  return icon;
}
function line(group, p, details, selected = false, language) {
  const rail = p.category === 0;
  const path = (color, weight, style = {}) =>
    L.polyline(p.route, {
      interactive: false,
      color,
      weight,
      lineCap: "round",
      smoothFactor: 0.4,
      ...style,
    }).addTo(group);
  const casing = path("#fff", 6, { opacity: 0.93 });
  const stroke = path(colors[p.category], rail ? 4 : 3.5);
  if (rail) path("white", 1.45, { dashArray: "5 5", lineCap: "butt" });
  const highlight = (on) => {
    stroke.setStyle({ weight: on ? 6 : rail ? 4 : 3.5 });
    casing.setStyle({ weight: on ? 9 : 6, color: on ? "#fff5b4" : "#fff" });
  };
  if (selected) highlight(true);
  if (details) {
    const target = path("transparent", 15, {
      interactive: true,
      bubblingMouseEvents: false,
    });
    target.bindTooltip(
      "<b>" +
        p.name +
        "</b><br/>" +
        p.metric +
        " · " +
        t("Ohjeellinen reitti", language),
      { sticky: true, opacity: 1 },
    );
    target
      .on("mouseover", () => highlight(true))
      .on("mouseout", () => highlight(selected));
    target.on("click", () => {
      target.closeTooltip();
      details(p);
    });
  }
  return (on) => highlight(on || selected);
}
function init(node, mini = false) {
  const map = L.map(node, {
    zoomControl: false,
    zoomSnap: 0.05,
    zoomDelta: 0.75,
    minZoom: 0,
    maxZoom: mini ? 8 : 18,
    preferCanvas: true,
    zoomAnimation: false,
    fadeAnimation: false,
    markerZoomAnimation: false,
    inertia: !mini,
    scrollWheelZoom: false,
    maxBounds: bounds,
    maxBoundsViscosity: 1,
    attributionControl: false,
  });
  const ro = new ResizeObserver(() => map.invalidateSize({ animate: false }));
  ro.observe(node);
  map.on("unload", () => ro.disconnect());
  return map;
}
export function Locator({ project: p, language }) {
  const ref = useRef(null);
  useEffect(() => {
    const map = init(ref.current, true);
    map.setView(p.point, 6.15);
    if (p.route) map.fitBounds(p.route, { padding: [22, 22], maxZoom: 7 });
    const base = basemap(map, language);
    base.local.addTo(map);
    if (p.route) line(map, p);
    L.marker(p.point, {
      icon: pin(p),
      interactive: false,
      keyboard: false,
    }).addTo(map);
    L.control
      .zoom({
        position: "topright",
        zoomInTitle: t("Lähennä sijaintia", language),
        zoomOutTitle: t("Loitonna sijaintia", language),
      })
      .addTo(map);
    L.control.scale({ imperial: false, maxWidth: 70 }).addTo(map);
    return () => map.remove();
  }, [p.id, language]);
  return (
    <div
      className="locator"
      aria-label={t("Sijainti kartalla –", language) + p.name}
      ref={ref}
    />
  );
}

export default function IndiaMap({
  candidates,
  open,
  items,
  type,
  choose,
  hover,
  details,
  focus,
  active,
  options,
  change,
  measure,
  setMeasure,
  api,
  onCursor,
  reset,
  language,
}) {
  const ref = useRef(null),
    mapRef = useRef(null),
    base = useRef(null),
    routes = useRef({}),
    marks = useRef({});
  const [zoom, setZoom] = useState(0),
    [failure, setFailure] = useState(false),
    [points, setPoints] = useState([]);
  const [history, setHistory] = useState({ back: false, forward: false });
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (focus) setVisible(true);
  }, [focus]);
  const [expand, setExpand] = useState(true);
  const [satellite, setSatellite] = useSatellite(mapRef);
  const showPins = zoom >= 3.6;
  const street = !satellite.on && (options.street || (!failure && zoom > 8));
  useEffect(() => {
    const map = init(ref.current);
    home(map);
    mapRef.current = map;
    base.current = basemap(map, language);
    L.control.attribution({ prefix: false }).addTo(map);
    L.control
      .scale({ imperial: false, maxWidth: 100, position: "bottomright" })
      .addTo(map);
    const update = () => setZoom(map.getZoom());
    map
      .on("zoomend", update)
      .on("mousemove", (e) => onCursor([e.latlng.lat, e.latlng.lng]));
    update();
    base.current.streets.on("tileerror", () => {
      setFailure(true);
      change("street", false);
    });
    api.current = {
      home: () => home(map),
      world: () => world(map),
      zoom: installZoom(map),
      navigate: viewHistory(map, setHistory),
      fit: (list) => {
        if (list.length)
          map.fitBounds(
            list.reduce(
              (extent, p) =>
                extent.extend(p.route ? L.latLngBounds(p.route) : p.point),
              L.latLngBounds([]),
            ),
            { padding: [50, 50], maxZoom: 7 },
          );
      },
      base: (v) => {
        setSatellite((s) => ({ ...s, on: false }));
        if (!v && map.getZoom() > 8) map.setZoom(8);
        setFailure(false);
        change("street", v);
      },
    };
    return () => {
      api.current = null;
      map.remove();
    };
  }, []);
  const [networkState, setNetworkState] = useState({});
  const [layerPanel, setLayerPanel] = useState(
    () => window.innerWidth > 1000 && window.innerHeight > 660,
  );
  useEffect(
    () =>
      mountNetworks(
        mapRef.current,
        options,
        language,
        measure,
        setNetworkState,
      ),
    [options.highway, options.railway, options.power, language, measure],
  );
  useEffect(() => {
    base.current?.labelMap(language);
  }, [language]);
  useEffect(() => {
    const b = base.current,
      m = mapRef.current;
    for (const name of ["borders", "names"]) {
      if (options[name]) b.local.addLayer(b[name]);
      else b.local.removeLayer(b[name]);
    }
    m.removeLayer(street ? b.local : b.streets);
    m.addLayer(street ? b.streets : b.local);
    // Keep the local vector layers usable if the online street tiles fail.
    m.setMaxZoom(failure ? 15 : 18);
  }, [options, street, failure]);
  useEffect(() => {
    const map = mapRef.current;
    if (!active) return;
    map.invalidateSize();
    if (!focus) return;
    if (focus.circle) {
      map.fitBounds(
        L.latLng(focus.circle.point).toBounds(focus.circle.radius * 2000),
        { padding: [35, 35] },
      );
      return;
    }
    if (focus.list) {
      api.current.fit(focus.list);
      return;
    }
    if (focus.home) {
      home(map);
      return;
    }
    if (focus.route) {
      map.fitBounds(focus.route, {
        padding: [55, 55],
        maxZoom: street ? 10 : 8,
        animate: false,
      });
    } else if (focus.point) {
      map.setView(focus.point, Math.max(6.6, map.getZoom()), {
        animate: false,
      });
    }
  }, [active, focus]);
  useEffect(() => {
    if (!options.leads || !showPins) return;
    const group = L.layerGroup().addTo(mapRef.current);
    for (const p of candidates) {
      if (!p.point) continue;
      const selected = focus?.lead === p.pageid;
      const text = p.title + " · " + t("Tarkistamaton ehdokas", language);
      const marker = L.marker(p.point, {
        icon: L.divIcon({
          className: "lead-pin" + (selected ? " selected" : ""),
          html: "<span></span>",
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        }),
        title: text,
        interactive: !measure,
        keyboard: !measure,
        riseOnHover: true,
        zIndexOffset: selected ? 5000 : 100,
      }).addTo(group);
      const el = marker.getElement();
      el.setAttribute("aria-label", text);
      if (!measure) {
        const label = document.createElement("span");
        label.textContent = text;
        marker.bindTooltip(label, { opacity: 1 });
        marker.on("click", () =>
          open({ type: "feed", tab: 2, lead: p.pageid }),
        );
        if (selected) marker.openTooltip();
      }
    }
    return () => group.remove();
  }, [candidates, options.leads, measure, showPins, language, focus, open]);
  useEffect(() => {
    const m = mapRef.current,
      group = L.layerGroup().addTo(m);
    function createLayers() {
      marks.current = {};
      routes.current = {};
      if (focus?.circle)
        L.circle(focus.circle.point, {
          radius: focus.circle.radius * 1000,
          color: "#1a5086",
          weight: 1.6,
          dashArray: "5 4",
          fillOpacity: 0.07,
          interactive: false,
        }).addTo(group);
      if (!visible) return;
      if (!showPins) {
        if (items.length && !measure) {
          const badge = L.marker([22, 79], {
            icon: L.divIcon({
              className: "india-badge",
              iconSize: [86, 26],
              html:
                new Intl.DisplayNames(language, { type: "region" }).of("IN") +
                " · " +
                items.length,
            }),
          }).addTo(group);
          badge
            .getElement()
            .setAttribute(
              "aria-label",
              t("Siirry Intian hankkeisiin", language),
            );
          badge.on("click", () => home(m));
          badge.getElement().onkeydown = (e) => {
            if (e.key === "Enter" || e.key === " ") home(m);
          };
        }
        return;
      }
      const sorted = focus?.point
        ? [...items].sort(
            (a, b) => Number(b.id === focus.id) - Number(a.id === focus.id),
          )
        : items;
      const lines = L.layerGroup();
      if (options.routes) {
        for (const p of [...sorted].reverse()) {
          if (p.route && options[p.category === 0 ? "rail" : "road"]) {
            routes.current[p.id] = line(
              lines,
              p,
              measure ? null : details,
              p.id === focus?.id,
              language,
            );
          }
        }
      }
      const leaders = new Map();
      function positionPins() {
        if (m.getZoom() <= 10 && !group.hasLayer(lines)) group.addLayer(lines);
        if (m.getZoom() > 10 && group.hasLayer(lines)) group.removeLayer(lines);
        for (const [p, position, offset] of separate(m, sorted)) {
          let pair = leaders.get(p.id);
          if (offset) {
            if (!pair) {
              const style = { interactive: false, color: colors[p.category] };
              pair = [
                L.polyline([p.point, position], {
                  ...style,
                  weight: 1.45,
                }).addTo(group),
                L.circleMarker(p.point, {
                  ...style,
                  radius: 2,
                  fillOpacity: 1,
                  weight: 0,
                }).addTo(group),
              ];
              leaders.set(p.id, pair);
            } else pair[0].setLatLngs([p.point, position]);
          } else if (pair) {
            pair.forEach((layer) => group.removeLayer(layer));
            leaders.delete(p.id);
          }
          const existing = marks.current[p.id];
          if (existing) {
            if (!existing.getLatLng().equals(position))
              existing.setLatLng(position);
            continue;
          }
          const marker = L.marker(position, {
            icon: pin(p),
            keyboard: !measure,
            interactive: !measure,
            riseOnHover: true,
          }).addTo(group);
          marks.current[p.id] = marker;
          const node = marker.getElement();
          node.setAttribute("aria-label", p.name);
          if (measure) continue;
          node.onkeydown = (e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              details(p);
            }
          };
          const html = () =>
            renderToStaticMarkup(
              <div className="hoverbox">
                <img src={image(p.photo)} alt="" />
                <div>
                  <b>{p.name}</b>
                  <small>{p.location}</small>
                  <small>
                    {t(phases[p.phase], language)} · {p.metric}
                  </small>
                </div>
              </div>,
            );
          marker.bindTooltip(html, {
            direction: "auto",
            offset: [17, 0],
            opacity: 1,
          });
          marker.on("click", () => {
            marker.closeTooltip();
            details(p);
          });
          marker.on("contextmenu", (e) => {
            L.DomEvent.preventDefault(e.originalEvent);
            details(p);
          });
          if (p.id === focus?.id) node.classList.add("located");
        }
      }
      positionPins();
      if (focus?.point && !measure) marks.current[focus.id]?.openTooltip();
      m.on("zoomend", positionPins);
      return () => m.off("zoomend", positionPins);
    }
    const detach = createLayers();
    return () => {
      detach?.();
      group.remove();
    };
  }, [
    items,
    showPins,
    visible,
    language,
    options.routes,
    options.road,
    options.rail,
    details,
    measure,
    focus,
  ]);
  useEffect(() => {
    const marker = marks.current[hover];
    if (!marker || measure) return;
    const light = routes.current[hover];
    light?.(true);
    marker.setZIndexOffset(1000).openTooltip();
    marker.getElement()?.classList.add("located");
    return () => {
      light?.(false);
      marker.closeTooltip();
      marker.setZIndexOffset(0);
      if (hover !== focus?.id) marker.getElement()?.classList.remove("located");
    };
  }, [items, hover, measure, focus, zoom]);
  useEffect(() => {
    const map = mapRef.current;
    if (!measure) {
      setPoints([]);
      return;
    }
    const mark = (e) => setPoints((prev) => [...prev, e.latlng]);
    map.on("click", mark);
    map.doubleClickZoom.disable();
    return () => {
      map.off("click", mark);
      map.doubleClickZoom.enable();
    };
  }, [measure]);
  useEffect(() => {
    const map = mapRef.current,
      g = L.layerGroup().addTo(map);
    if (points.length) {
      L.polyline(points, {
        color: "#152939",
        weight: 2,
        dashArray: "7 4",
        interactive: false,
      }).addTo(g);
      points.forEach((v, i) => {
        const dot = L.circleMarker(v, {
          radius: 5,
          weight: 2,
          color: "#142838",
          fillColor: "#fff",
          fillOpacity: 1,
          interactive: false,
        }).addTo(g);
        if (i > 0)
          dot
            .bindTooltip(km(v.distanceTo(points[i - 1])), {
              permanent: true,
              direction: "top",
            })
            .openTooltip();
      });
    }
    return () => g.remove();
  }, [points]);
  const length = points.reduce(
    (d, x, i) => d + (i ? x.distanceTo(points[i - 1]) : 0),
    0,
  );
  return (
    <section className={"map" + (measure ? " measuring" : "")} hidden={!active}>
      <div
        ref={ref}
        className="canvas"
        aria-label={t("Intian hankekartta", language)}
      />
      <div className="network-panel mapbox">
        <button
          className="network-head"
          aria-expanded={layerPanel}
          onClick={() => setLayerPanel(!layerPanel)}
        >
          <Layers aria-hidden="true" />
          {t("Verkkotasot", language)} <ChevronDown />
        </button>
        {layerPanel && (
          <div>
            {Object.entries(networks).map(([key, { label, color }]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={options[key]}
                  onChange={(e) => change(key, e.target.checked)}
                />
                <i style={{ borderColor: color }} />
                {t(label, language)}
                {options[key] && networkState[key] === "loading" && (
                  <span title={t("Ladataan tasoa…", language)}>…</span>
                )}
                {options[key] && networkState[key] === "error" && (
                  <strong>{t("Latausvirhe", language)}</strong>
                )}
              </label>
            ))}
            <hr />
            <label>
              <input
                type="checkbox"
                checked={visible}
                onChange={(e) => setVisible(e.target.checked)}
              />
              {t("Hankemerkit", language)}
            </label>
            <label>
              <input
                type="checkbox"
                checked={options.routes}
                disabled={!visible}
                onChange={(e) => change("routes", e.target.checked)}
              />
              {t("Ohjeelliset reitit", language)}
            </label>
            <small>
              {t(
                zoom < 3
                  ? "Lähennä Intiaan"
                  : zoom < 7
                    ? "Tarkenna karttaa nähdäksesi lisää linjoja."
                    : "Tarkastele linjaa napsauttamalla.",
                language,
              )}
            </small>
          </div>
        )}
      </div>
      <Console
        {...{
          mapRef,
          language,
          items,
          visible,
          setVisible,
          measure,
          satellite,
          leads: options.leads,
          change,
          leadCount: candidates.filter((p) => p.point).length,
          setSatellite,
        }}
      />
      <div className="zoom mapbox">
        <button
          title={t("Lähennä (+)", language)}
          onClick={() => api.current.zoom(0.75)}
        >
          <Plus />
        </button>
        <button
          title={t("Loitonna (−)", language)}
          onClick={() => api.current.zoom(-0.75)}
        >
          <Minus />
        </button>
        <button
          title={t("Koko Intia", language) + " (Home)"}
          onClick={() => api.current.home()}
        >
          <Crosshair />
        </button>
        <button
          title={t("Koko maailma", language)}
          onClick={() => api.current.world()}
        >
          <Globe2 />
        </button>
        <button
          disabled={!history.back}
          title={t("Edellinen karttanäkymä", language) + " ([)"}
          onClick={() => api.current.navigate(-1)}
        >
          <ArrowLeft />
        </button>
        <button
          disabled={!history.forward}
          title={t("Seuraava karttanäkymä", language) + " (])"}
          onClick={() => api.current.navigate(1)}
        >
          <ArrowRight />
        </button>
        <output title={t("Zoomaustaso", language)}>Z {zoom.toFixed(2)}</output>
      </div>
      {failure && (
        <button
          className="mapbox warning"
          onClick={() => api.current.base(true)}
        >
          {t("Katukartta ei latautunut · Yritä uudelleen", language)}
        </button>
      )}
      {!items.length && (
        <button className="mapbox warning" onClick={reset}>
          {t("Ei hakutuloksia · Tyhjennä rajaukset", language)}
        </button>
      )}
      {measure && (
        <div className="measure mapbox">
          <Ruler />
          {points.length < 2 ? (
            points.length ? (
              t("Valitse seuraava piste", language)
            ) : (
              t("Valitse alkupiste", language)
            )
          ) : (
            <b>
              {t("Yhteensä", language)} {km(length)}
            </b>
          )}
          <button
            disabled={!points.length}
            title={t("Poista viimeinen piste", language)}
            onClick={() => setPoints(points.slice(0, -1))}
          >
            <Undo2 />
          </button>
          <button
            onClick={() => setMeasure(false)}
            title={t("Lopeta mittaus", language)}
          >
            <X />
          </button>
        </div>
      )}
      {options.legend && (
        <div className="legend mapbox">
          <button
            className="legend-head"
            aria-expanded={expand}
            onClick={() => setExpand(!expand)}
          >
            {t("Hanketyypit", language)} <ChevronDown size={14} />
          </button>
          {expand &&
            categories.map((name, i) => {
              const Symbol = icons[i];
              return (
                <button
                  key={i}
                  title={t(name, language)}
                  aria-pressed={type === i}
                  onClick={() => choose(type === i ? -1 : i)}
                >
                  <i style={{ background: colors[i] }}>
                    <Symbol />
                  </i>
                  {t(name, language)}
                  {type === i && <Check size={14} />}
                </button>
              );
            })}
          {expand && options.routes && (
            <div className="route-key">
              <small>
                {zoom > 10
                  ? t("Loitonna nähdäksesi reitit", language)
                  : zoom < 3.6
                    ? t("Lähennä Intiaan", language)
                    : t("Ohjeelliset reitit", language)}
              </small>
              {[
                ["rail", t("Rautatie", language)],
                ["road", t("Maantie", language)],
              ].map(([key, title]) => (
                <button
                  key={key}
                  aria-pressed={options[key]}
                  title={
                    title + " · " + t("Näytä tai piilota reitit", language)
                  }
                  onClick={() => change(key, !options[key])}
                >
                  <span className={key} />
                  {title}
                  {options[key] && <Check />}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {!street && <span className="attribution">Natural Earth · Leaflet</span>}
    </section>
  );
}
