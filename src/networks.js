import L from "leaflet";
import { translate as t } from "./i18n";

// Ranks correspond to the network classes in scripts/networks.py.
export const networks = {
  highway: { label: "Päätiet", color: "#a75415", zoom: [3, 6.25, 9] },
  railway: { label: "Rataverkko", color: "#174775", zoom: [3, 5.75, 8] },
  power: { label: "Sähkölinjat", color: "#882788", zoom: [3, 5.75, 8] },
};
const keys = Object.keys(networks);
const cache = new Map();
const world = 2 ** 26;
const cell = world / 256;

async function load(key) {
  let blob;
  if (globalThis.bharatNetworks) {
    const bytes = atob(globalThis.bharatNetworks[key]);
    const raw = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) raw[i] = bytes.charCodeAt(i);
    blob = new Blob([raw]);
  } else {
    const path = "./networks/" + key + ".bin";
    if (location.protocol === "file:") {
      // Electron loads packaged assets from disk.
      blob = await new Promise((resolve, reject) => {
        const req = new XMLHttpRequest();
        req.open("GET", path);
        req.responseType = "blob";
        req.onload = () => resolve(req.response);
        req.onerror = reject;
        req.send();
      });
    } else {
      const response = await fetch(path);
      if (!response.ok) throw new Error("Missing " + key);
      blob = await response.blob();
    }
  }
  const stream = blob.stream().pipeThrough(new DecompressionStream("gzip"));
  return decode(await new Response(stream).arrayBuffer());
}

function decode(buffer) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const start = 8 + view.getUint32(0, true);
  const labels = JSON.parse(new TextDecoder().decode(bytes.subarray(8, start)));
  const xy = new Int32Array(view.getUint32(4, true) * 2);
  const cells = new Map();
  let pos = start,
    next = 0;
  function number() {
    let n = 0,
      b,
      shift = 0;
    do {
      b = view.getUint8(pos++);
      n |= (b & 127) << shift;
      shift += 7;
    } while (b & 128);
    return n;
  }
  function delta() {
    const n = number();
    return (n >>> 1) ^ -(n & 1);
  }
  while (pos < bytes.length) {
    const info = labels[number()];
    const from = next,
      end = from + number() * 2;
    let x = number(),
      y = number();
    let left = x,
      right = x,
      top = y,
      bottom = y;
    for (; next < end; next += 2) {
      if (next > from) {
        x += delta();
        y += delta();
      }
      xy[next] = x;
      xy[next + 1] = y;
      left = Math.min(x, left);
      right = Math.max(x, right);
      top = Math.min(y, top);
      bottom = Math.max(y, bottom);
    }
    const line = { from, end, info, left, right, top, bottom };
    for (let i = Math.floor(left / cell); i <= Math.floor(right / cell); i++)
      for (
        let j = Math.floor(top / cell);
        j <= Math.floor(bottom / cell);
        j++
      ) {
        const key = i * 256 + j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(line);
      }
  }
  // Restrict work to spatial buckets that intersect the current viewport.
  function query(x, y, w, h, rank) {
    const lines = new Set();
    for (
      let i = Math.max(0, Math.floor(x / cell));
      i <= Math.min(255, Math.floor((x + w) / cell));
      i++
    )
      for (
        let j = Math.max(0, Math.floor(y / cell));
        j <= Math.min(255, Math.floor((y + h) / cell));
        j++
      ) {
        const bucket = cells.get(i * 256 + j);
        if (!bucket) continue;
        for (const line of bucket)
          if (
            line.info[0] <= rank &&
            line.left <= x + w &&
            line.right >= x &&
            line.top <= y + h &&
            line.bottom >= y
          )
            lines.add(line);
      }
    return lines;
  }
  return { xy, query };
}

function paint(ctx, layer, key, z, scale, origin, size, rank) {
  const { xy, query } = layer;
  const lines = query(
    origin.x / scale,
    origin.y / scale,
    size.x / scale,
    size.y / scale,
    rank,
  );
  const width = Math.min(3.6, Math.max(0.75, (z - 3) * 0.32));
  const color = networks[key].color;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.globalAlpha = z < 6 ? 0.65 : 0.94;
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath();
  let count = 0;
  for (const { from, end } of lines) {
    let x = xy[from] * scale - origin.x,
      y = xy[from + 1] * scale - origin.y;
    ctx.moveTo(x, y);
    for (let i = from + 2; i < end; i += 2) {
      const a = xy[i] * scale - origin.x,
        b = xy[i + 1] * scale - origin.y;
      if (i + 2 < end && Math.abs(a - x) + Math.abs(b - y) < 1) continue;
      ctx.lineTo(a, b);
      x = a;
      y = b;
    }
    if (++count % 1500 === 0) {
      ctx.stroke();
      ctx.beginPath();
    }
  }
  ctx.stroke();
}

function hit(layer, rank, point, distance) {
  const { xy, query } = layer;
  const { x, y } = point;
  let info, nearest, segment;
  for (const line of query(
    x - distance,
    y - distance,
    distance * 2,
    distance * 2,
    rank,
  )) {
    for (let i = line.from + 2; i < line.end; i += 2) {
      const a = xy[i - 2],
        b = xy[i - 1],
        dx = xy[i] - a,
        dy = xy[i + 1] - b;
      const k = Math.max(
        0,
        Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)),
      );
      const d = Math.hypot(x - a - dx * k, y - b - dy * k);
      if (d < distance) {
        distance = d;
        info = line.info;
        segment = xy.subarray(line.from, line.end);
        nearest = L.point(a + dx * k, b + dy * k);
      }
    }
  }
  return { distance, info, nearest, segment };
}

function inspect(map, latlng, selected, language) {
  const node = document.createElement("section");
  node.className = "network-info";
  function add(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    node.append(el);
    return el;
  }
  const {
    key,
    info: [, spec, name, extra = {}],
  } = selected;
  add(
    "small",
    t("Kartoitettu verkko", language) +
      " / " +
      t(networks[key].label, language),
  );
  if (name) add("b", name);
  const tr = (x) => t(x, language);
  const field = (label, value) => {
    const row = add("div", "");
    const title = document.createElement("span");
    title.textContent = tr(label);
    row.append(title, document.createTextNode(value));
  };
  const unknown = tr("Ei tietoa");
  field(
    key === "power"
      ? "Jännite"
      : key === "railway"
        ? "Raideleveys"
        : "Tienumero",
    spec || unknown,
  );
  if (extra["construction:date"])
    field("Rakennettu", extra["construction:date"]);
  field("Käyttöönotto", extra.start_date || extra.opening_date || unknown);
  for (const [tag, label] of Object.entries({
    operator: "Operaattori",
    lanes: "Kaistat",
    maxspeed: "Nopeusrajoitus",
    surface: "Pinta",
    electrified: "Sähköistys",
    circuits: "Virtapiirit",
    cables: "Johtimet",
    frequency: "Hz",
    voltage: "V",
  })) {
    if (!extra[tag] || (tag === "voltage" && key === "power" && spec)) continue;
    field(
      label,
      extra[tag] +
        (tag === "maxspeed" && /^\d+$/.test(extra[tag]) ? " km/h" : ""),
    );
  }
  if (extra.from || extra.to)
    field("Reitti", [extra.from || "?", extra.to || "?"].join(" – "));
  const pts = [];
  for (let i = 0; i < selected.segment.length; i += 2)
    pts.push(map.unproject([selected.segment[i], selected.segment[i + 1]], 18));
  const path = L.polyline(pts, {
    interactive: false,
    weight: 5,
    color: "#008477",
  }).addTo(map);
  const km =
    pts.slice(1).reduce((n, p, i) => n + p.distanceTo(pts[i]), 0) / 1000;
  field(
    "Valittu karttaosuus",
    km.toLocaleString(language, { maximumFractionDigits: 3 }) + " km",
  );
  const fit = add("button", tr("Näytä osuus"));
  fit.className = "control";
  fit.onclick = () =>
    map.fitBounds(path.getBounds(), { maxZoom: 16, padding: [45, 45] });

  const { lat, lng } = latlng;
  const locate = add("button", t("Lähennä sijaintia", language));
  locate.className = "control";
  locate.onclick = () => {
    map.closePopup();
    map.setView(
      latlng,
      Math.min(map.getMaxZoom(), Math.max(10, map.getZoom() + 2)),
      { animate: false },
    );
  };
  add("code", lat.toFixed(5) + ", " + lng.toFixed(5));
  const z = Math.max(12, Math.round(map.getZoom()));
  const url =
    key === "power"
      ? "https://openinframap.org/#" + z + "/" + lat + "/" + lng
      : key === "railway"
        ? "https://www.openrailwaymap.org/?style=standard&lat=" +
          lat +
          "&lon=" +
          lng +
          "&zoom=" +
          z
        : "https://www.openstreetmap.org/#map=" + z + "/" + lat + "/" + lng;
  const link = add(
    "a",
    {
      power: "OpenInfraMap",
      railway: "OpenRailwayMap",
      highway: "OpenStreetMap",
    }[key],
  );
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return L.popup({
    maxWidth: 310,
    minWidth: 224,
    maxHeight: Math.max(130, map.getSize().y - 125),
  })
    .once("remove", () => path.remove())
    .setLatLng(latlng)
    .setContent(node)
    .openOn(map);
}

export function mountNetworks(map, options, language, measure, setState) {
  const enabled = keys.filter((k) => options[k]);
  if (!enabled.length) return;
  const pane = map.getPane("networks") || map.createPane("networks");
  pane.style.zIndex = 375;
  pane.style.pointerEvents = "none";
  const canvas = L.DomUtil.create("canvas", "leaflet-layer", pane);
  const ctx = canvas.getContext("2d");
  const ready = {};
  let active = true,
    popup,
    frame,
    detail;
  const attribution =
    '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> · ODbL';
  map.attributionControl.addAttribution(attribution);
  function rank(key) {
    return networks[key].zoom.filter((min) => map.getZoom() >= min).length - 1;
  }
  function draw() {
    const size = map.getSize();
    if (!size.x || !size.y) return;
    const margin = size.multiplyBy(0.28).round();
    const extent = size.add(margin.multiplyBy(2));
    const top = map.containerPointToLayerPoint(margin.multiplyBy(-1));
    const origin = map.getPixelOrigin().add(top);
    const scale = map.getZoomScale(map.getZoom(), 18);
    const dpr = Math.min(devicePixelRatio, 1.5);
    canvas.width = extent.x * dpr;
    canvas.height = extent.y * dpr;
    canvas.style.width = extent.x + "px";
    canvas.style.height = extent.y + "px";
    ctx.scale(dpr, dpr);
    L.DomUtil.setPosition(canvas, top);
    for (const key of enabled)
      if (ready[key] && rank(key) >= 0)
        paint(
          ctx,
          ready[key],
          key,
          map.getZoom(),
          scale,
          origin,
          extent,
          rank(key),
        );
  }
  function repaint() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }
  function click(e) {
    const point = map.project(e.latlng, 18);
    let distance = 6 / map.getZoomScale(map.getZoom(), 18),
      selected;
    for (const key of enabled) {
      if (!ready[key] || rank(key) < 0) continue;
      const result = hit(ready[key], rank(key), point, distance);
      if (result.info) {
        selected = { key, ...result };
        distance = result.distance;
      }
    }
    if (selected)
      popup = inspect(
        map,
        map.unproject(selected.nearest, 18),
        selected,
        language,
      );
  }
  if (!measure) map.on("click", click);
  map.on("moveend resize", repaint);
  function loadLevel() {
    const next = map.getZoom() >= 7;
    if (next === detail) return;
    detail = next;
    for (const key of enabled) {
      const file = next ? key : key + "-overview";
      const status = (value) => {
        if (active && next === detail)
          setState((prev) => ({ ...prev, [key]: value }));
      };
      if (!cache.has(file)) {
        status("loading");
        cache.set(
          file,
          load(file).catch((err) => {
            cache.delete(file);
            throw err;
          }),
        );
      }
      cache.get(file).then(
        (layer) => {
          if (!active || next !== detail) return;
          ready[key] = layer;
          status("ready");
          repaint();
        },
        () => status("error"),
      );
    }
  }
  map.on("zoomend", loadLevel);
  loadLevel();
  return () => {
    active = false;
    map.off("zoomend", loadLevel);
    popup?.remove();
    map.off("click", click);
    map.off("moveend resize", repaint);
    map.attributionControl?.removeAttribution(attribution);
    cancelAnimationFrame(frame);
    canvas.remove();
  };
}
