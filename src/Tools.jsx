import React, { useState } from "react";
import history from "./map/history.json";
import { projects } from "./projects";
import { translate as t } from "./i18n";
import "./tools.css";

// Pratt parser. Only the listed operators, constants and functions are accepted.
function calculate(input, deg) {
  const tokens =
    input
      .toLowerCase()
      .replaceAll(",", ".")
      .match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[^\s]/g) || [];
  let i = 0;
  function need(c) {
    if (tokens[i++] !== c) throw Error();
  }
  const functions = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    ln: Math.log,
    log: Math.log10,
    sqrt: Math.sqrt,
    abs: Math.abs,
    exp: Math.exp,
  };
  function parse(min = 0) {
    const x = tokens[i++];
    let n;
    if (x === "(") {
      n = parse();
      need(")");
    } else if (x === "-" || x === "+") n = (x === "-" ? -1 : 1) * parse(3);
    else if (x === "π" || x === "pi") n = Math.PI;
    else if (x === "e") n = Math.E;
    else if (Object.hasOwn(functions, x)) {
      need("(");
      let a = parse();
      need(")");
      if (deg && ["sin", "cos", "tan"].includes(x)) a *= Math.PI / 180;
      if (x === "tan" && Math.abs(Math.cos(a)) < 1e-14) throw Error();
      n = functions[x](a);
    } else n = Number(x);
    while (true) {
      const op = tokens[i],
        prec = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 }[op];
      if (typeof prec !== "number" || prec < min) break;
      i++;
      const b = parse(prec + (op === "^" ? 0 : 1));
      n =
        op === "+"
          ? n + b
          : op === "-"
            ? n - b
            : op === "*"
              ? n * b
              : op === "/"
                ? n / b
                : n ** b;
    }
    if (!Number.isFinite(n)) throw Error();
    return n;
  }
  const result = parse();
  if (i !== tokens.length) throw Error();
  return String(+result.toPrecision(13));
}
export function Calculator({ language }) {
  const [value, set] = useState(""),
    [deg, mode] = useState(true),
    [error, fail] = useState(false),
    [log, record] = useState([]);
  function key(k) {
    fail(false);
    if (k === "C") return set("");
    if (k === "⌫") return set(value.slice(0, -1));
    if (k === "=") {
      try {
        const answer = calculate(value, deg);
        record([[value, answer, deg], ...log].slice(0, 8));
        set(answer);
      } catch {
        fail(true);
      }
      return;
    }
    set((value + k).slice(0, 200));
  }
  return (
    <div className="win-scroll calc">
      <input
        autoFocus
        aria-label={t("Lauseke", language)}
        value={value}
        maxLength={200}
        onChange={(e) => {
          set(e.target.value);
          fail(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") key("=");
        }}
      />
      {error && <p role="alert">{t("Tarkista lauseke", language)}</p>}
      <div>
        <button onClick={() => mode(!deg)}>{deg ? "DEG" : "RAD"}</button>
        {[
          "sin(",
          "cos(",
          "tan(",
          "sqrt(",
          "ln(",
          "log(",
          "exp(",
          "abs(",
          "π",
          "(",
          ")",
          "^",
          "⌫",
          "C",
          "7",
          "8",
          "9",
          "/",
          "*",
          "4",
          "5",
          "6",
          "-",
          "+",
          "1",
          "2",
          "3",
          "0",
          ".",
          "=",
        ].map((k) => (
          <button key={k} onClick={() => key(k)}>
            {k}
          </button>
        ))}
      </div>
      {log.map(([v, a, d], i) => (
        <button
          key={i}
          onClick={() => {
            mode(d);
            set(v);
            fail(false);
          }}
        >
          {d ? "DEG" : "RAD"} · {v} = {a}
        </button>
      ))}
    </div>
  );
}
const number = (s) => parseFloat(s.replaceAll(" ", "").replace(",", "."));
const prices = new Map(
  projects
    .filter(
      (p) => p.cost && /^\d[\d ,]* (km|m)\b/.test(p.metric) && p.category <= 2,
    )
    .map((p) => [
      p.id,
      {
        length: number(p.metric) / (p.metric.includes(" km") ? 1 : 1000),
        cost: number(p.cost),
      },
    ]),
);
export function Statistics({ model }) {
  const { language, items, details } = model,
    tr = (x) => t(x, language);
  const [years, set] = useState(5);
  const rows = items
    .filter((p) => prices.has(p.id))
    .map((p) => ({ p, ...prices.get(p.id) }))
    .sort((a, b) => b.cost / b.length - a.cost / a.length);
  const fmt = (n) => n.toLocaleString(language, { maximumFractionDigits: 2 });
  return (
    <div className="win-scroll stats">
      <h2>
        {tr("Valtateiden rakentaminen")} ·{" "}
        <a
          href="https://pib.gov.in/PressReleaseIframePage.aspx?PRID=1993425"
          target="_blank"
          rel="noopener noreferrer"
        >
          MoRTH 2023
        </a>
      </h2>
      <table>
        <thead>
          <tr>
            <th>FY</th>
            <th>km</th>
            <th>{tr("km/päivä")}</th>
          </tr>
        </thead>
        <tbody>
          {[
            [4410, 12.1],
            [6061, 16.6],
            [8231, 22.6],
            [9829, 26.9],
            [10855, 29.7],
            [10237, 28.1],
            [13327, 36.5],
            [10457, 28.6],
            [10331, 28.3],
          ].map(([length, pace], i) => (
            <tr key={i}>
              <td>
                {2014 + i}–{2015 + i}
              </td>
              <td>{fmt(length)}</td>
              <td>
                <meter max={40} value={pace} /> {fmt(pace)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>{tr("Verkon nettomuutos")} · RBI</h2>
      <p>{tr("Pituuden muutos ei mittaa suoraan rakentamista.")}</p>
      <div>
        {["140", "141"].map((k) => {
          const { years, rows } = history[k],
            values = rows["ALL INDIA"];
          return (
            <section key={k}>
              <h3>
                {tr(k === "140" ? "Valtateiden pituus" : "Rataverkon pituus")} ·
                km
              </h3>
              {years.map((y, i) => {
                if (!i) return null;
                const delta = values[i] - values[i - 1];
                return (
                  <div key={y}>
                    <code>
                      {years[i - 1]}–{y}
                    </code>
                    <meter
                      min="0"
                      max={Math.max(
                        ...values
                          .slice(1)
                          .map((v, j) => Math.abs(v - values[j])),
                      )}
                      value={Math.abs(delta)}
                    />
                    <b>
                      {delta > 0 ? "+" : ""}
                      {fmt(delta)}
                    </b>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
      <h2>
        {tr("Yksikköhinta ja tavoitetahti")} · {rows.length}
      </h2>
      <p>
        {tr(
          "Arvio jaettuna ilmoitetulla pituudella. Eri hintavuosia ja laajuuksia.",
        )}
      </p>
      <label>
        {tr("Oletettu rakennusaika vuosina")}{" "}
        <input
          type="number"
          min="1"
          max="100"
          value={years}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <table>
        <thead>
          <tr>
            {[tr("Hanke"), "km", "₹ bn", "₹ M/km", "km/" + tr("vuosi")].map(
              (x) => (
                <th key={x}>{x}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ p, length, cost }) => (
            <tr key={p.id}>
              <td>
                <button onClick={() => details(p)}>{p.name}</button>
              </td>
              <td>{fmt(length)}</td>
              <td>{fmt(cost)}</td>
              <td>{fmt((cost * 1000) / length)}</td>
              <td>{years >= 1 && years <= 100 ? fmt(length / years) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p>{tr("Ei hakutuloksia.")}</p>}
    </div>
  );
}
