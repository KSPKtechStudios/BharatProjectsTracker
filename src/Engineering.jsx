import { Years, readValue, areaName, SatelliteTools } from "./TimeLayers";
import history from "./map/history.json";
import React, { useEffect, useState } from "react";
import L from "leaflet";
import { SlidersHorizontal, ChevronDown, Download } from "lucide-react";
import { features, urls } from "./map/regions.json";
import { translate as t } from "./i18n";
import { categories, phases, wiki } from "./projects";

const modes = {
  140: [
    "Valtateiden pituus",
    "km",
    "12/2025",
    [1000, 3000, 6000, 10000],
    ["#ffe9c7", "#fdc476", "#f69239", "#cc5416", "#833511"],
  ],
  141: [
    "Rataverkon pituus",
    "km",
    "03/2025",
    [100, 1000, 3000, 5000],
    ["#e2f2ff", "#a3cef3", "#629fd4", "#2d72b3", "#173e73"],
  ],
  139: [
    "Uusiutuva sähköteho",
    "MW",
    "03/2025",
    [100, 1000, 5000, 15000],
    ["#def4e5", "#9cdbbc", "#52b68d", "#16816d", "#095345"],
  ],
};
function exportGeo(items, language) {
  const point = ([lat, lon]) => [lon, lat];
  const features = items.flatMap((p) => {
    const properties = {
      id: p.id,
      name: p.name,
      agency: p.agency,
      category: t(categories[p.category], language),
      status: t(phases[p.phase], language),
      source: wiki(p.title),
    };
    const feature = (type, coordinates) => ({
      type: "Feature",
      properties: { ...properties, approximate: true },
      geometry: { type, coordinates },
    });
    return [
      feature("Point", point(p.point)),
      ...(p.route
        ? [
            {
              type: "Feature",
              properties: {
                ...properties,
                geometrySource: "© OpenStreetMap contributors · ODbL",
                coverage: "partial",
              },
              geometry: {
                type: "MultiLineString",
                coordinates: p.route.map((l) => l.map(point)),
              },
            },
          ]
        : []),
    ];
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify({ type: "FeatureCollection", features })], {
      type: "application/geo+json",
    }),
  );
  link.download = "Bharat-WGS84.geojson";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
export function Console({
  mapRef,
  language,
  items,
  visible,
  setVisible,
  measure,
  leads,
  change,
  leadCount,
  satellite,
  setSatellite,
}) {
  const tr = (x) => t(x, language);
  const [mode, setMode] = useState(""),
    [alpha, setAlpha] = useState(68),
    [open, setOpen] = useState(false);
  const [title, unit, , limits, palette] = modes[mode] || [];
  const [area, setArea] = useState("ALL INDIA"),
    [index, setIndex] = useState(0);
  const year = history[mode]?.years[index];
  const date = (mode === "140" && year >= 2022 ? "12/" : "03/") + year;

  useEffect(() => {
    if (!mode) return;
    const map = mapRef.current;
    const layer = L.geoJSON(features, {
      interactive: !measure,
      style: ({ properties: p }) => {
        const value = readValue(mode, p.name, index);
        return {
          color: "#36495d",
          weight: areaName(mode, p.name) === area ? 2.4 : 0.85,
          fillOpacity: alpha / 100,
          fillColor:
            value == null
              ? "#adb5bc"
              : palette[limits.filter((n) => value >= n).length],
        };
      },
      onEachFeature: ({ properties: p }, area) => {
        const name = areaName(mode, p.name),
          value = readValue(mode, p.name, index);
        if (history[mode].rows[name])
          area.on("click", () => {
            setArea(name);
            setOpen(true);
          });
        area.bindTooltip(
          "<b>" +
            name +
            "</b><br>" +
            tr(title) +
            " · " +
            year +
            " · " +
            (value == null
              ? tr("Ei tietoa")
              : value.toLocaleString(language) + " " + unit),
          { sticky: true },
        );
        area
          .on("mouseover", () => area.setStyle({ weight: 2 }))
          .on("mouseout", () => layer.resetStyle(area));
      },
    }).addTo(map);
    layer.bringToBack();
    return () => layer.remove();
  }, [mode, alpha, language, measure, index, area]);
  return (
    <div className="console mapbox">
      <button
        className="console-head"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal size={15} />
        {tr("Analyysi")} ·{" "}
        {mode
          ? "RBI " + mode + " · " + year
          : satellite.on
            ? "NASA " + (satellite.side ? "B" : "A")
            : "GIS"}
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="console-tools">
          <label>
            {tr("Osavaltiot")}
            <select
              value={mode}
              onChange={(e) => {
                const key = e.target.value;
                setMode(key);
                setIndex(key ? history[key].years.length - 1 : 0);
                setArea("ALL INDIA");
              }}
            >
              <option value="">{tr("Ei tilastotasoa")}</option>
              {Object.entries(modes).map(([id, [label]]) => (
                <option key={id} value={id}>
                  {tr(label)}
                </option>
              ))}
            </select>
          </label>
          {mode && (
            <>
              <div className="console-line">
                <b>
                  {unit} · {date}
                </b>
                <a href={urls[mode]} target="_blank" rel="noreferrer">
                  RBI {mode} ↗ PDF
                </a>
              </div>
              <Years
                {...{
                  mode,
                  index,
                  setIndex,
                  area,
                  setArea,
                  tr,
                  language,
                  unit,
                }}
              />
              <div className="ramp">
                {palette.map((color, i) => (
                  <span key={color} style={{ borderColor: color }}>
                    {i ? limits[i - 1] : 0}+
                  </span>
                ))}
              </div>
              <small>■ {tr("Ei tietoa")}</small>
              <label className="console-line">
                {tr("Peittävyys")}{" "}
                <input
                  type="range"
                  min="10"
                  max="95"
                  value={alpha}
                  onChange={(e) => setAlpha(+e.target.value)}
                />
                {alpha}%
              </label>
            </>
          )}
          <SatelliteTools
            settings={satellite}
            setSettings={setSatellite}
            tr={tr}
          />
          <label className="console-line">
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
            />
            {tr("Hankkeet ja reitit")}
          </label>
          <label className="console-line">
            <input
              type="checkbox"
              checked={leads}
              onChange={(e) => change("leads", e.target.checked)}
            />
            <span className="lead-symbol" /> {tr("Hanke-ehdokkaat")} (
            {leadCount})
          </label>
          <button
            className="control"
            disabled={!items.length}
            onClick={() => exportGeo(items, language)}
          >
            <Download size={14} />
            {tr("Vie GeoJSON")} ({items.length})
          </button>
        </div>
      )}
    </div>
  );
}
export function Analysis({ p, model }) {
  const [radius, setRadius] = useState(100);
  const tr = (x) => t(x, model.language);
  const near = model.all.filter(
    (o) => L.latLng(p.point).distanceTo(o.point) <= radius * 1000,
  );
  const segments =
    p.route?.slice(1).map((b, i) => {
      const a = p.route[i],
        rad = Math.PI / 180,
        lon = (b[1] - a[1]) * rad,
        x = a[0] * rad,
        y = b[0] * rad;
      const bearing = Math.atan2(
        Math.sin(lon) * Math.cos(y),
        Math.cos(x) * Math.sin(y) - Math.sin(x) * Math.cos(y) * Math.cos(lon),
      );
      return [L.latLng(a).distanceTo(b) / 1000, (bearing / rad + 360) % 360];
    }) || [];
  const fmt = (n) =>
    n.toLocaleString(model.language, { maximumFractionDigits: 2 });
  return (
    <details className="analysis">
      <summary>{tr("Paikkatietoanalyysi")}</summary>
      <label>
        {tr("Säde")}{" "}
        <select value={radius} onChange={(e) => setRadius(+e.target.value)}>
          {[10, 25, 50, 100, 250, 500].map((r) => (
            <option key={r} value={r}>
              {r} km
            </option>
          ))}
        </select>
      </label>
      <button
        className="control"
        onClick={() =>
          model.showGroup(near, p.name + " · " + radius + " km", {
            point: p.point,
            radius,
          })
        }
      >
        {tr("Näytä kartalla")} ({near.length})
      </button>
      {!!segments.length && (
        <>
          <p>
            {tr("Ohjeellisen karttaviivan pituus")} ·{" "}
            <b>{fmt(segments.reduce((n, [v]) => n + v, 0))} km</b>
          </p>
          <table>
            <thead>
              <tr>
                <th>{tr("Osaväli")}</th>
                <th>km</th>
                <th>{tr("Alkusuunta")} °</th>
              </tr>
            </thead>
            <tbody>
              {segments.map(([km, b], i) => (
                <tr key={i}>
                  <td>
                    {i + 1}–{i + 2}
                  </td>
                  <td>{fmt(km)}</td>
                  <td>{fmt(b)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </details>
  );
}
