import React, { useEffect, useState } from "react";
import {
  Bookmark,
  MapPin,
  ArrowUpRight,
  RefreshCw,
  Search,
  Activity,
  History,
  ScanSearch,
  ChartNoAxesColumn,
  CheckCheck,
} from "lucide-react";
import { categories, phases, colors, projects, wiki } from "./projects";
import { Locator } from "./Map";
import { translate } from "./i18n";
import { inspectRevisions } from "./feed";
import { sources } from "./discovery";
import "./monitor.css";

const tabs = [
  ["Lähdevirta", Activity],
  ["Muutosloki", History],
  ["Hanke-ehdokkaat", ScanSearch],
  ["Kustannusarviot", ChartNoAxesColumn],
];
const amounts = new Map(
  projects
    .filter((p) => p.cost)
    .map((p) => [
      p.id,
      parseFloat(p.cost.replaceAll(" ", "").replace(",", ".")),
    ]),
);
const diff = (n) => "https://en.wikipedia.org/w/index.php?diff=" + n;
const date = (v, l) =>
  v
    ? new Date(v).toLocaleString(l, { dateStyle: "medium", timeStyle: "short" })
    : "—";
const marked = (p, m) => (p.pageid ? p.pinned : m.saved.includes(p.id));
const changed = (entry) =>
  entry.previous !== undefined &&
  entry.phase !== undefined &&
  entry.previous !== entry.phase;
export function unread(feed, saved) {
  return (
    feed.changes.filter((e) => e.checked > feed.readAt && saved.includes(e.id))
      .length + feed.candidates.filter((p) => p.firstSeen > feed.readAt).length
  );
}
function Revisions({ title, tr, language }) {
  const [rows, set] = useState(null);
  const [load, start] = useState(0);
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let current = true;
    inspectRevisions(title, controller.signal)
      .then((result) => {
        if (current) set(result);
      })
      .catch(() => {
        if (current) set(false);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      current = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [load, title]);
  if (!rows)
    return (
      <button
        className="control"
        disabled={load > 0 && rows === null}
        onClick={() => {
          set(null);
          start(load + 1);
        }}
      >
        <History />
        {rows === false
          ? tr("Haku epäonnistui · Yritä uudelleen")
          : load
            ? tr("Haetaan lähteitä…")
            : tr("Hae muokkaushistoria")}
      </button>
    );
  return (
    <div className="revisions">
      <h4>Wikipedia · {tr("Muokkaukset")}</h4>
      {rows.map((r, i) => {
        const delta = r.size - rows[i + 1]?.size;
        return (
          <a
            key={r.revid}
            href={diff(r.revid)}
            target="_blank"
            rel="noreferrer"
          >
            {date(r.timestamp, language)}
            <span>
              {Number.isFinite(delta)
                ? (delta > 0 ? "+" : "") + delta.toLocaleString(language) + " B"
                : "—"}
            </span>
            <ArrowUpRight size={13} />
          </a>
        );
      })}
    </div>
  );
}
function Inspector({ row, model, tr }) {
  const { p, entry } = row;
  const { language, feed } = model;
  const candidate = !!p.pageid;
  const saved = marked(p, model);
  return (
    <section className="inspector">
      <div className="monitor-actions">
        <b>
          {candidate
            ? "WP " + p.pageid
            : "BPT " + String(p.id).padStart(3, "0")}
        </b>
        <button
          className="control"
          aria-pressed={saved}
          onClick={() => (candidate ? feed.pin(p) : model.toggle(p.id))}
        >
          <Bookmark fill={saved ? "currentColor" : "none"} />
          {tr(saved ? "Poista tallennus" : "Tallenna hanke")}
        </button>
      </div>
      <h2>{p.name || p.title}</h2>
      <p>{candidate ? tr("Tarkistamaton ehdokas") : p.location}</p>
      {p.point ? (
        <Locator
          project={{ ...p, id: p.id ?? p.pageid, name: p.name || p.title }}
          language={language}
        />
      ) : (
        <p>{tr("Lähteessä ei ole karttapistettä.")}</p>
      )}
      {candidate && p.point && (
        <button className="control" onClick={() => model.locateLead(p)}>
          <MapPin />
          {tr("Näytä kartalla")}
        </button>
      )}
      {!candidate && (
        <div className="monitor-actions">
          <button className="control primary" onClick={() => model.details(p)}>
            {tr("Hanketiedot")}
          </button>
          <button className="control" onClick={() => model.locate(p)}>
            <MapPin />
            {tr("Näytä kartalla")}
          </button>
        </div>
      )}
      <dl>
        {[
          [tr("Tyyppi"), tr(categories[p.category])],
          [tr("Tila"), !candidate && tr(phases[p.phase])],
          [tr("Toteuttaja"), p.agency],
          [tr("Kustannusarvio"), p.cost],
          [
            tr("Tilan lähde"),
            !candidate &&
              (feed.items[p.id]?.phase !== undefined
                ? "Wikipedia"
                : tr("Hankekooste")),
          ],
          [tr("Lähteen muokkaus"), date(entry.timestamp, language)],
          [
            tr("Tarkistettu"),
            date(
              candidate
                ? feed.leadCheckedByCategory?.[p.category]
                : entry.checked,
              language,
            ),
          ],
          [tr("Havaittu"), p.firstSeen && date(p.firstSeen, language)],
        ].map(([label, v]) =>
          v ? (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{v}</dd>
            </div>
          ) : null,
        )}
      </dl>
      <div className="monitor-links">
        <a href={wiki(p.title)} target="_blank" rel="noreferrer">
          Wikipedia <ArrowUpRight size={14} />
        </a>
        {entry.revision && (
          <a href={diff(entry.revision)} target="_blank" rel="noreferrer">
            {tr("Muutos")} #{entry.revision}
            <ArrowUpRight size={14} />
          </a>
        )}
      </div>
      <Revisions title={p.title} tr={tr} language={language} />
    </section>
  );
}
export function Monitor({ model, panel }) {
  const { language, feed, all, saved } = model;
  const tr = (v) => translate(v, language);
  const [tab, setTab] = useState(panel.tab ?? 0),
    [only, setOnly] = useState(false),
    [filter, setFilter] = useState(""),
    [category, setCategory] = useState(""),
    [selection, select] = useState(
      panel.lead
        ? "w" + panel.lead
        : panel.project != null
          ? "p" + panel.project
          : "",
    );
  const leads = tab === 2,
    budget = tab === 3,
    log = tab === 1;
  const count = unread(feed, saved);
  const base = leads
    ? feed.candidates.map((p) => ({ p, entry: p, key: "w" + p.pageid }))
    : log
      ? feed.changes.map((entry) => ({
          p: all.find((p) => p.id === entry.id),
          entry,
          key: entry.id + "-" + entry.revision,
        }))
      : all.map((p) => ({ p, entry: feed.items[p.id] || {}, key: "p" + p.id }));
  const rows = base.filter(
    ({ p }) =>
      p &&
      (!only || marked(p, model)) &&
      (category === "" || p.category === Number(category)) &&
      [p.name, p.title, p.agency, p.location]
        .join(" ")
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  );
  const list = budget
    ? rows
        .filter(({ p }) => amounts.has(p.id))
        .sort((a, b) => amounts.get(b.p.id) - amounts.get(a.p.id))
    : log
      ? rows
      : rows.sort(
          (a, b) =>
            (b.p.firstSeen || 0) - (a.p.firstSeen || 0) ||
            (b.entry.timestamp || "").localeCompare(a.entry.timestamp || ""),
        );
  const active = list.find((row) => row.key === selection) || list[0];
  const scroll = React.useRef(null);
  useEffect(() => {
    if (selection)
      scroll.current
        ?.querySelector('[aria-pressed="true"]')
        ?.scrollIntoView({ block: "nearest" });
  }, [selection]);
  const state = leads ? feed.leadState : feed.state;
  const checked = leads ? feed.leadChecked : feed.checked;
  const total = leads ? Object.keys(sources).length : all.length;
  const fetched = leads ? feed.sourceCount : feed.count || 0;
  const msg =
    state === "loading"
      ? "Haetaan lähteitä…"
      : state === "offline"
        ? "Haku epäonnistui · paikalliset tiedot"
        : fetched < total
          ? "Osittainen päivitys"
          : "Tarkistettu";
  const desc = [
    "Muokkaus voi koskea mitä tahansa artikkelin tietoa.",
    "Paikalliset havainnot · seuranta alkaa ensimmäisestä tarkistuksesta.",
    "Wikipedian luokista löydetyt kohteet voivat olla suunnitelmia tai jo valmistuneita.",
    "Arviot koskevat eri vuosia ja vaiheita. Toteutuneita menoja ei ole vahvistettu.",
  ][tab];
  return (
    <section className="monitor">
      <div className="monitor-top">
        <div>
          <b>{budget ? tr("Kustannusarviot") : tr(msg)}</b>
          <span>
            {budget
              ? list.length + " / " + rows.length + " · INR"
              : fetched +
                " / " +
                total +
                " · " +
                date(checked, language) +
                " · " +
                (leads ? 15 : 5) +
                " min"}
          </span>
        </div>
        {count > 0 && (
          <button
            className="control"
            title={tr("Kuittaa ilmoitukset")}
            onClick={feed.acknowledge}
          >
            <CheckCheck />
            {tr("Kuittaa")} ({count})
          </button>
        )}
        <button
          className="control"
          disabled={feed.state === "loading" || feed.leadState === "loading"}
          onClick={feed.sync}
        >
          <RefreshCw />
          {tr("Päivitä")}
        </button>
      </div>
      <div className="monitor-tabs">
        {tabs.map(([label, Icon], i) => (
          <button
            key={i}
            aria-pressed={tab === i}
            onClick={() => {
              setTab(i);
              select("");
              setFilter("");
              setOnly(false);
              setCategory("");
            }}
          >
            <Icon size={16} />
            {tr(label)}
          </button>
        ))}
      </div>
      <div className="monitor-main">
        <div className="ledger">
          <div className="ledger-filters">
            <label>
              <Search size={16} />
              <input
                value={filter}
                placeholder={tr("Hae")}
                onChange={(e) => setFilter(e.target.value)}
              />
            </label>
            <select
              aria-label={tr("Tyyppi")}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">{tr("Kaikki tyypit")}</option>
              {categories.map((c, i) => (
                <option key={i} value={i}>
                  {tr(c)}
                </option>
              ))}
            </select>
            <button
              className="control"
              aria-pressed={only}
              onClick={() => setOnly(!only)}
            >
              <Bookmark />
              {tr("Tallennetut")}
            </button>
          </div>
          <p>{tr(desc)}</p>
          <div className="ledger-head">
            <span>
              {tr("Hanke")} ({list.length})
            </span>
            <span>
              {tr(
                budget
                  ? "Kustannusarvio"
                  : log
                    ? "Havaittu"
                    : "Lähteen muokkaus",
              )}
            </span>
          </div>
          <div
            className="ledger-scroll"
            ref={scroll}
            key={tab + filter + category + only}
          >
            {!list.length && (
              <p>
                {tr(
                  log && !base.length
                    ? "Ei havaittuja muutoksia."
                    : only
                      ? "Ei tallennettuja hankkeita"
                      : "Ei hakutuloksia",
                )}
              </p>
            )}
            {list.map(({ p, key, entry }) => (
              <button
                key={key}
                aria-pressed={active.key === key}
                onClick={() => select(key)}
              >
                <span>
                  <strong>
                    {marked(p, model) && (
                      <Bookmark size={12} fill="currentColor" />
                    )}{" "}
                    {p.name || p.title}
                  </strong>
                  {budget ? (
                    <span className="budget-track">
                      <i
                        style={{
                          width:
                            (100 * amounts.get(p.id)) /
                              amounts.get(list[0].p.id) +
                            "%",
                          background: colors[p.category],
                        }}
                      />
                    </span>
                  ) : (
                    <small>
                      {tr(categories[p.category])} ·{" "}
                      {leads
                        ? p.point
                          ? tr("Karttapiste")
                          : tr("Tarkistamaton ehdokas")
                        : log
                          ? changed(entry)
                            ? tr(phases[entry.previous]) +
                              " → " +
                              tr(phases[entry.phase])
                            : tr("Muokkaus")
                          : tr(phases[p.phase])}
                    </small>
                  )}
                </span>
                <span>
                  {budget
                    ? p.cost
                    : date(log ? entry.checked : entry.timestamp, language)}
                  {(leads ? p.firstSeen : log ? entry.checked : 0) >
                    feed.readAt && (
                    <small className="new-change">{tr("Uusi")}</small>
                  )}
                </span>
              </button>
            ))}
          </div>
          <div className="ledger-bottom">
            {!leads && list.length > 0 && (
              <button
                className="control"
                onClick={() =>
                  model.showGroup(
                    [...new Set(list.map((r) => r.p))],
                    tr(tabs[tab][0]),
                  )
                }
              >
                <MapPin />
                {tr("Näytä hankkeet kartalla")}
              </button>
            )}
            {leads && <span>Wikipedia · {tr("Tarkistamaton ehdokas")}</span>}
          </div>
        </div>
        {active && (
          <Inspector key={active.key} row={active} model={model} tr={tr} />
        )}
      </div>
    </section>
  );
}
