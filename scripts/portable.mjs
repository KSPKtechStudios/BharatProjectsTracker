// Produce a single, self-contained file from the static Vite build.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname } from "node:path";

const output = process.argv[2] || "release/BharatTracker.html";
const read = (path) => readFileSync("dist/" + path, "utf8");
const url = (path, type) =>
  "data:" + type + ";base64," + readFileSync("dist/" + path).toString("base64");
const icon = url("bharat.svg", "image/svg+xml");
const photos = Object.fromEntries(
  readdirSync("dist/photos")
    .filter((name) => name.endsWith(".jpg"))
    .map((name) => [name.slice(0, -4), url("photos/" + name, "image/jpeg")]),
);
const logos = Object.fromEntries(
  readdirSync("dist/logos")
    .filter((name) => name.endsWith(".png"))
    .map((name) => [name.slice(0, -4), url("logos/" + name, "image/png")]),
);
let html = read("index.html");
const script = html.match(/<script [^>]+src="([^"]+)"[^>]*><\/script>/);
const sheet = html.match(/<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/);
const css = read(sheet[1]).replace(
  /url\(\.\/([\w.-]+\.woff2)\)/g,
  (_, name) => "url(" + url("assets/" + name, "font/woff2") + ")",
);
const networks = Object.fromEntries(
  readdirSync("dist/networks")
    .filter((name) => name.endsWith(".bin"))
    .map((name) => [
      name.slice(0, -4),
      readFileSync("dist/networks/" + name).toString("base64"),
    ]),
);
const js = (
  "globalThis.bharatNetworks=" +
  JSON.stringify(networks) +
  ";" +
  "globalThis.bharatPhotos=" +
  JSON.stringify(photos) +
  ";globalThis.bharatLogos=" +
  JSON.stringify(logos) +
  ";" +
  read(script[1])
)
  .replaceAll("./bharat.svg", icon)
  .replace(/new URL\("([\w.-]+\.webp)",import.meta.url\).href/g, (_, name) =>
    JSON.stringify(url("assets/" + name, "image/webp")),
  )
  .replace(/<\/script/gi, "<\\/script")
  .replaceAll("\r\n", "\n");
const hash = createHash("sha256").update(js).digest("base64");
html = html
  .replaceAll("./bharat.svg", icon)
  .replace(
    "default-src 'self';",
    "default-src 'self'; font-src data:; script-src 'sha256-" + hash + "';",
  )
  .replace(script[0], "")
  .replace(sheet[0], () => "<style>" + css + "</style>")
  .replace("</body>", () => '<script type="module">' + js + "</script></body>");
html += "\n<!--\n" + read("licenses.txt").replaceAll("--", "—") + "\n-->";
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, html);
console.log(output, Object.keys(photos).length, "photos");
