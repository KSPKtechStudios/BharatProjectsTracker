import React, { useEffect, useState } from "react";
import L from "leaflet";
import { ChevronLeft, ChevronRight, Satellite } from "lucide-react";
import history from "./map/history.json";
export function areaName(mode, region) {
  return mode !== "139" && ["Jammu and Kashmir", "Ladakh"].includes(region)
    ? "Jammu and Kashmir + Ladakh"
    : region;
}
export function readValue(mode, name, index) {
  const series = history[mode].rows[areaName(mode, name)];
  return series ? series[index] : mode === "141" ? 0 : null;
}
export function Years({
  mode,
  index,
  setIndex,
  area,
  setArea,
  tr,
  language,
  unit,
}) {
  const { years, rows } = history[mode];
  const series = rows[area] || years.map(() => null);
  const value = series[index],
    prev = series[index - 1],
    peak = Math.max(...series, 1);
  const fmt = (v) => (v == null ? "—" : v.toLocaleString(language));
  const delta = prev != null && value != null ? value - prev : null;
  return (
    <div className="years">
      <select
        value={area}
        onChange={(e) => setArea(e.target.value)}
        aria-label={tr("Alue")}
      >
        <option value="ALL INDIA">{tr("Koko Intia")}</option>
        {Object.keys(rows)
          .filter((n) => n !== "ALL INDIA")
          .sort()
          .map((n) => (
            <option key={n}>{n}</option>
          ))}
      </select>
      <div className="timeline-metric">
        <strong>
          {fmt(value)} {unit}
        </strong>
        {delta != null && (
          <span>
            {years[index - 1]} → {years[index]} · {delta > 0 ? "+" : ""}
            {fmt(delta)}
          </span>
        )}
      </div>
      <div className="year-bars">
        {years.map((year, i) => (
          <button
            key={year}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            title={year + " · " + fmt(series[i]) + " " + unit}
          >
            <i
              style={{
                height:
                  series[i] == null ? 0 : Math.max(1, (series[i] * 48) / peak),
              }}
            />
            <span>{String(year).slice(-2)}</span>
          </button>
        ))}
      </div>
      <div className="year-range">
        <button
          disabled={index === 0}
          onClick={() => setIndex(index - 1)}
          aria-label={tr("Edellinen vuosi")}
        >
          <ChevronLeft size={15} />
        </button>
        <input
          type="range"
          min="0"
          max={years.length - 1}
          value={index}
          aria-label={tr("Vuosi")}
          aria-valuetext={String(years[index])}
          onChange={(e) => setIndex(+e.target.value)}
        />
        <button
          disabled={index === years.length - 1}
          onClick={() => setIndex(index + 1)}
          aria-label={tr("Seuraava vuosi")}
        >
          <ChevronRight size={15} />
        </button>
      </div>
      {mode === "140" && <small>{tr("Vuodelta 2020 ei ole tietoa.")}</small>}
    </div>
  );
}
const day = (n) =>
  new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
export function SatelliteTools({ settings, setSettings, tr }) {
  const { dates, side, on, failed } = settings;
  const patch = (v) => setSettings((s) => ({ ...s, ...v }));
  return (
    <div className="sat-control">
      <label>
        <Satellite size={16} /> NASA · Terra MODIS{" "}
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => patch({ on: e.target.checked, failed: false })}
        />
      </label>
      {on && (
        <>
          {dates.map((v, i) => (
            <div className="sat-date" key={i}>
              <button
                className="control"
                aria-pressed={side === i}
                onClick={() => patch({ side: i })}
              >
                {i ? "B" : "A"}
              </button>
              <input
                aria-label={tr("Kuvauspäivä") + " " + (i ? "B" : "A")}
                type="date"
                min="2000-02-24"
                max={day(0)}
                value={v}
                onChange={(e) => {
                  const date = e.target.value;
                  if (date && e.target.validity.valid)
                    patch({
                      side: i,
                      dates: dates.map((d, k) => (k === i ? date : d)),
                    });
                }}
              />
            </div>
          ))}
          <small>
            {failed
              ? tr("Kuvien lataus epäonnistui.")
              : tr(
                  "Vaihda päivää A- ja B-painikkeilla. Pilvet ja aineistoaukot voivat peittää alueen.",
                )}
          </small>
        </>
      )}
    </div>
  );
}
export function useSatellite(mapRef) {
  const [settings, setSettings] = useState(() => ({
    dates: [day(3), day(368)],
    side: 0,
    on: false,
    failed: false,
  }));
  const { on, dates, side } = settings;
  const date = dates[side];
  useEffect(() => {
    if (!on) return;
    const map = mapRef.current;
    if (!map.getPane("satellite")) {
      const pane = map.createPane("satellite");
      pane.style.zIndex = 365;
      pane.style.pointerEvents = "none";
    }
    setSettings((s) => ({ ...s, failed: false }));
    const tile = L.tileLayer(
      "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/" +
        date +
        "/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpeg",
      {
        pane: "satellite",
        maxNativeZoom: 9,
        maxZoom: 18,
        noWrap: true,
        opacity: 0.94,
        attribution: "NASA EOSDIS GIBS · Terra MODIS · " + date,
      },
    );
    const fail = () =>
      setSettings((s) => (s.failed ? s : { ...s, failed: true }));
    tile.on("tileerror", fail).addTo(map);
    return () => {
      tile.off("tileerror", fail);
      tile.remove();
    };
  }, [on, date]);
  return [settings, setSettings];
}
