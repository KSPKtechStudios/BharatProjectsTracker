import React, {
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Map as MapIcon,
  Table2,
  Users,
  Building2,
  Bookmark,
  PanelLeft,
  LocateFixed,
  Layers,
  Ruler,
  GitCompareArrows,
  Download,
  RefreshCw,
  Search,
  X,
  ChevronDown,
  ChevronRight,
  Check,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  FileSpreadsheet,
  Printer,
  Info,
  SquareDashed,
  Undo2,
  Crosshair,
  List,
  Maximize2,
  Sun,
  Moon,
  Globe2,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import IndiaMap, { coords, icons } from "./Map";
import { projects, categories, phases, colors, wiki } from "./projects";
import { people } from "./people";
import { useFeed, read, save } from "./feed";
import { image } from "./photos";
import { Window, Phase, Save, Portrait } from "./Windows";
import "./style.css";

const views = ["Kartta", "Hanketaulukko", "Henkilöt", "Profiilit"];
const viewIcons = [MapIcon, Table2, Users, Building2];
const defaultLayers = {
  borders: true,
  names: true,
  network: true,
  routes: true,
  road: true,
  rail: true,
  legend: true,
  street: false,
};
const layerNames = {
  borders: "Osavaltioiden rajat",
  names: "Paikannimet",
  network: "Päätiet",
  routes: "Hankkeiden reitit",
  legend: "Karttaselite",
};
const linksFor = (id) => projects.filter((p) => p.links[id]);
const personIds = Object.keys(people).sort(
  (a, b) => linksFor(b).length - linksFor(a).length,
);
const searchText = (s) =>
  s
    .toLowerCase()
    .replace(/[-–—]/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const columns = [
  ["Hanke", (p) => p.name],
  ["Alue", (p) => p.location],
  ["Tyyppi", (p) => categories[p.category]],
  ["Tila", (p) => phases[p.phase]],
  ["Laajuus", (p) => p.metric],
  ["Kustannusarvio", (p) => p.cost || ""],
  ["Toteuttaja", (p) => p.agency],
];
function exportCsv(items) {
  const csv = [
    ...columns,
    ["Leveysaste", (p) => p.point[0]],
    ["Pituusaste", (p) => p.point[1]],
    [
      "Avainhenkilöt",
      (p) =>
        Object.keys(p.links)
          .map((k) => people[k][0])
          .join(", "),
    ],
    ["Lähde", (p) => wiki(p.title)],
  ];
  const rows = [
    csv.map(([label]) => label),
    ...items.map((p) => csv.map(([, get]) => get(p))),
  ];
  const text = rows
    .map((row) =>
      row
        .map((cell) => '"' + String(cell).replaceAll('"', '""') + '"')
        .join(";"),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "Bharat-hankkeet.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
function Clock() {
  const [now, set] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => set(new Date()), 10000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="clock" title="Intian paikallisaika">
      <i>☸</i>
      {now.toLocaleTimeString("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
      })}{" "}
      IST
    </div>
  );
}
function MenuBox({ title, icon: Icon, rows, menu, setMenu, id = title }) {
  const ref = useRef(null);
  const active = menu === id;
  function keys(e) {
    if (e.key === "Escape") {
      setMenu(null);
      ref.current.firstElementChild.focus();
    }
    if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    if (!active) setMenu(id);
    requestAnimationFrame(() => {
      const list = Array.from(
        ref.current?.querySelectorAll("[role=menuitem]:not(:disabled)") || [],
      );
      const pos = list.indexOf(document.activeElement);
      list[
        pos < 0
          ? 0
          : (pos + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length
      ]?.focus();
    });
  }
  return (
    <div
      ref={ref}
      className={"menu " + id}
      onKeyDown={keys}
      onMouseEnter={() => {
        if (menu && id !== "layers" && menu !== "layers") setMenu(id);
      }}
      onBlur={(e) => {
        if (
          active &&
          e.relatedTarget &&
          !e.currentTarget.contains(e.relatedTarget)
        )
          setMenu(null);
      }}
    >
      <button
        aria-expanded={active}
        title={title}
        onClick={() => setMenu(active ? null : id)}
      >
        {Icon && <Icon />}
        <span>{title}</span>
        {Icon && <ChevronDown />}
      </button>
      {active && (
        <div className="menu-list" role="menu">
          {rows.map((entry, i) => {
            if (!entry) return <hr key={i} />;
            const [label, action, icon, short, checked, disabled] = entry;
            const Symbol = checked ? Check : icon;
            return (
              <button
                key={i}
                role="menuitem"
                disabled={disabled}
                onClick={() => {
                  action();
                  if (id !== "layers") setMenu(null);
                }}
              >
                {Symbol ? <Symbol /> : <i />}
                {label}
                <kbd>{short}</kbd>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
function Select({ label, options, value, set }) {
  return (
    <label className="select">
      <span>{options[value] || label}</span>
      <ChevronDown />
      <select
        value={value}
        aria-label={label}
        onChange={(e) => set(+e.target.value)}
      >
        <option value={-1}>{label}</option>
        {options.map((name, i) => (
          <option key={i} value={i}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
function Status({ feed, items, cursor, measure, tab, count }) {
  return (
    <footer className="status">
      <span>
        <i className={feed.state} />
        {feed.state === "offline"
          ? "Paikallinen aineisto"
          : feed.state === "ready"
            ? feed.count + " lähdettä tarkistettu"
            : "Haetaan lähteitä…"}
      </span>
      <span>
        {tab === 2
          ? count + " henkilöä"
          : tab === 3
            ? count + " toteuttajaa"
            : items.length + " / " + projects.length + " hanketta"}
      </span>
      {tab === 0 && (
        <>
          <span className="status-hint">
            {measure
              ? "Mittaustila · Valitse pisteet kartalta · Esc lopettaa"
              : "Valitse hanke kartalta tai luettelosta"}
          </span>
          <span className="position right" ref={cursor}>
            WGS 84
          </span>
        </>
      )}
      <span className={tab === 0 ? "projection" : "right"}>
        {tab === 0 ? "EPSG:3857" : "Bharat Tracker"}
      </span>
    </footer>
  );
}
function SortIcon({ field, sort }) {
  const Icon =
    field !== sort.field ? ArrowUpDown : sort.descending ? ArrowDown : ArrowUp;
  return <Icon />;
}
function App() {
  const feed = useFeed();
  const [dark, setDark] = useState(() => read("theme", "light") === "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    save("theme", dark ? "dark" : "light");
  }, [dark]);
  const [tab, setTab] = useState(0),
    [q, setQ] = useState(""),
    [personQ, setPersonQ] = useState("");
  const [type, setType] = useState(-1),
    [status, setStatus] = useState(-1),
    [onlySaved, setOnlySaved] = useState(false);
  const [group, setGroup] = useState(null),
    [saved, setSaved] = useState(() => read("bookmarks", []));
  const [sort, setSort] = useState({ field: -1, descending: false }),
    [compare, setCompare] = useState([]);
  const [side, setSide] = useState(true),
    [width, setWidth] = useState(() => read("sidebar", 345));
  const [mobile, setMobile] = useState(false),
    [hover, setHover] = useState(null);
  const [panels, setPanels] = useState([]),
    [menu, setMenu] = useState(null);
  const [measure, setMeasure] = useState(false),
    [options, setOptions] = useState(defaultLayers);
  const [focus, setFocus] = useState(null),
    cursor = useRef(null);
  const setCursor = useCallback((point) => {
    if (cursor.current) cursor.current.textContent = coords(point);
  }, []);
  const list = useRef(null),
    input = useRef(null),
    api = useRef(null),
    serial = useRef(0);
  const open = useCallback((panel) => {
    const key = ++serial.current;
    setMenu(null);
    setHover(null);
    setPanels((prev) => [...prev, { ...panel, key }]);
  }, []);
  const close = () => setPanels((prev) => prev.slice(0, -1));
  const details = useCallback(
    (p) => open({ type: "project", id: p.id }),
    [open],
  );
  const change = useCallback(
    (name, value) => setOptions((prev) => ({ ...prev, [name]: value })),
    [],
  );
  const all = useMemo(
    () =>
      projects.map((p) => ({
        ...p,
        phase: feed.items[p.id]?.phase ?? p.phase,
      })),
    [feed.items],
  );
  const items = useMemo(() => {
    const words = searchText(q).trim().split(/\s+/);
    const rows = all.filter((p) => {
      if (
        (group && !group.ids.includes(p.id)) ||
        (onlySaved && !saved.includes(p.id)) ||
        (type !== -1 && p.category !== type) ||
        (status !== -1 && p.phase !== status)
      )
        return false;
      const text = searchText(
        [
          p.name,
          p.title,
          p.location,
          p.agency,
          categories[p.category],
          p.summary,
          ...Object.keys(p.links).map((k) => people[k][0]),
        ].join(" "),
      );
      return words.every((w) => text.includes(w));
    });
    if (sort.field >= 0) {
      const value = columns[sort.field][1];
      rows.sort((a, b) => {
        const x = value(a),
          y = value(b);
        if (!x || !y) return Number(!x) - Number(!y);
        const delta =
          sort.field === 5
            ? parseFloat(x.replaceAll(" ", "").replace(",", ".")) -
              parseFloat(y.replaceAll(" ", "").replace(",", "."))
            : x.localeCompare(y, "fi", { numeric: true });
        return delta * (sort.descending ? -1 : 1);
      });
    }
    return rows;
  }, [all, group, q, onlySaved, saved, type, status, sort]);
  const directory = personIds.filter((id) =>
    searchText(
      [...people[id], ...linksFor(id).map((p) => p.name)].join(" "),
    ).includes(searchText(personQ.trim())),
  );
  const agencies = [...new Set(projects.map((p) => p.agency))].sort((a, b) =>
    a.localeCompare(b, "fi"),
  );
  const agencyDirectory = agencies.filter((name) =>
    searchText(
      name +
        " " +
        projects
          .filter((p) => p.agency === name)
          .map((p) => p.name + " " + p.location)
          .join(" "),
    ).includes(searchText(q.trim())),
  );
  function order(field) {
    setSort({ field, descending: sort.field === field && !sort.descending });
  }
  function toggle(id) {
    const next = saved.includes(id)
      ? saved.filter((k) => k !== id)
      : [...saved, id];
    setSaved(next);
    save("bookmarks", next);
  }
  function addToComparison(id) {
    setCompare((arr) =>
      arr.includes(id)
        ? arr.filter((k) => k !== id)
        : arr.length < 3
          ? [...arr, id]
          : arr,
    );
  }
  function reset() {
    if (focus?.list) setFocus({ home: true });
    setType(-1);
    setStatus(-1);
    setQ("");
    setGroup(null);
    setOnlySaved(false);
    setPersonQ("");
  }
  function go(i) {
    setTab(i);
    setMenu(null);
    setMobile(false);
    setHover(null);
    setMeasure(false);
  }
  function mapCommand(action) {
    if (tab !== 0) go(0);
    requestAnimationFrame(() => api.current?.[action]?.(items));
  }
  function locate(p) {
    go(0);
    if (!items.some((i) => i.id === p.id)) reset();
    setPanels([]);
    setFocus({ ...p });
  }
  function showGroup(rows, label = "Vertailu") {
    go(0);
    reset();
    setSide(true);
    setPanels([]);
    setGroup({ ids: rows.map((p) => p.id), label });
    setFocus({ list: rows });
  }
  function byPerson(id) {
    showGroup(
      all.filter((p) => p.links[id]),
      people[id][0],
    );
  }
  function showAgency(id) {
    open({ type: "agency", id });
  }
  function toggleMeasure() {
    if (tab !== 0) go(0);
    setMobile(false);
    setMeasure(!measure);
  }
  function showSaved() {
    if (tab === 2) go(0);
    setOnlySaved(!onlySaved);
    setSide(true);
    if (tab !== 1) setMobile(true);
  }
  function find() {
    if (tab === 0) {
      setSide(true);
      setMobile(true);
    }
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.select();
    });
  }
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else
      document.documentElement.requestFullscreen?.().catch(() => {
        setSide((v) => !v);
      });
  }
  useEffect(() => {
    list.current?.scrollTo(0, 0);
    setHover(null);
  }, [type, status, q, sort, onlySaved, group, tab]);
  useEffect(() => {
    const outside = (e) => {
      if (!e.target.closest(".menu")) setMenu(null);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  useEffect(() => {
    function key(e) {
      if (panels.length) return;
      if (e.key === "Escape") {
        setMenu(null);
        setMobile(false);
        setMeasure(false);
        if (e.target.tagName === "INPUT") e.target.blur();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        find();
        return;
      }
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target.closest("input,select,textarea") ||
        menu
      )
        return;
      if (["1", "2", "3"].includes(e.key)) {
        go(+e.key - 1);
        return;
      }
      if (e.key.toLowerCase() === "v") open({ type: "comparison" });
      if (e.key.toLowerCase() === "m") toggleMeasure();
      if (tab === 0 && e.key === "Home") {
        e.preventDefault();
        api.current.home();
      }
      if (
        tab === 0 &&
        ["+", "=", "-"].includes(e.key) &&
        !e.target.closest(".leaflet-container")
      )
        api.current.zoom(e.key === "-" ? -0.75 : 0.75);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const layerRows = [
    [
      "Maastokartta",
      () => {
        go(0);
        api.current.base(false);
      },
      null,
      null,
      !options.street,
    ],
    [
      "Katukartta",
      () => {
        go(0);
        api.current.base(true);
      },
      null,
      null,
      options.street,
    ],
    null,
    ...Object.entries(layerNames).map(([k, label]) => [
      label,
      () => change(k, !options[k]),
      null,
      null,
      options[k],
      options.street && ["borders", "names", "network"].includes(k),
    ]),
  ];
  const menus = {
    Tiedosto: [
      [
        "Avaa hanke…",
        () => {
          go(0);
          setSide(true);
          setMobile(true);
          requestAnimationFrame(() => input.current?.focus());
        },
        Search,
      ],
      null,
      [
        "Vie rajatut hankkeet CSV-muodossa",
        () => exportCsv(items),
        FileSpreadsheet,
        null,
        false,
        !items.length,
      ],
      ["Tulosta näkymä", () => window.print(), Printer, "Ctrl P"],
      null,
      ["Lähdepäivitykset", () => open({ type: "feed" }), RefreshCw],
    ],
    Näytä: [
      ...views.map((v, i) => [
        v,
        () => go(i),
        viewIcons[i],
        String(i + 1),
        tab === i,
      ]),
      null,
      [
        "Sivupalkki",
        () => {
          go(0);
          setSide(!side);
        },
        PanelLeft,
        null,
        side,
      ],
      ["Vain tallennetut", showSaved, Bookmark, null, onlySaved],
      ["Koko näyttö", fullscreen, Maximize2],
    ],
    Kartta: [
      ["Koko Intia", () => mapCommand("home"), LocateFixed, "Home"],
      ["Koko maailma", () => mapCommand("world"), Globe2],
      [
        "Sovita tuloksiin",
        () => mapCommand("fit"),
        SquareDashed,
        null,
        false,
        !items.length,
      ],
      null,
      ...layerRows,
    ],
    Työkalut: [
      ["Hae", find, Search, "Ctrl K"],
      ["Mittaa etäisyys", toggleMeasure, Ruler, "M", measure],
      [
        "Vertaa hankkeita",
        () => open({ type: "comparison" }),
        GitCompareArrows,
        "V",
      ],
      null,
      ["Poista rajaukset", reset, Undo2],
      ["Päivitä lähteet", feed.sync, RefreshCw],
    ],
    Ohje: [["Käyttö ja tietolähteet", () => open({ type: "help" }), Info]],
  };
  const model = {
    open,
    close,
    all,
    items,
    details,
    locate,
    showGroup,
    byPerson,
    showAgency,
    feed,
    saved,
    toggle,
    compare,
    addToComparison,
    exportCsv,
  };
  const filtered = !!(q || type !== -1 || status !== -1 || group || onlySaved);
  const search = (
    <label className="search">
      <Search />
      <input
        ref={input}
        value={tab === 2 ? personQ : q}
        onChange={(e) => (tab === 2 ? setPersonQ : setQ)(e.target.value)}
        placeholder={
          tab === 2
            ? "Hae henkilöä tai hanketta"
            : tab === 3
              ? "Hae toteuttajaa tai hanketta"
              : "Hae hanketta tai sijaintia"
        }
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            if (tab === 2 && directory.length)
              open({ type: "person", id: directory[0] });
            else if (tab === 3 && agencyDirectory.length)
              open({ type: "agency", id: agencyDirectory[0] });
            else if (tab !== 2 && items.length) details(items[0]);
          }
        }}
      />
      {(tab === 2 ? personQ : q) ? (
        <button
          title="Tyhjennä haku"
          onClick={() => (tab === 2 ? setPersonQ("") : setQ(""))}
        >
          <X />
        </button>
      ) : (
        <kbd>Ctrl K</kbd>
      )}
    </label>
  );
  const filters = (
    <div className="filters">
      {search}
      {tab < 2 && (
        <>
          <div className="picks">
            <Select
              label="Kaikki tyypit"
              value={type}
              set={setType}
              options={categories}
            />
            <Select
              label="Kaikki tilat"
              value={status}
              set={setStatus}
              options={phases}
            />
          </div>
          {group && (
            <button className="group-filter" onClick={() => reset()}>
              {group.label}
              <X />
            </button>
          )}
          {filtered && (
            <button className="reset" onClick={reset}>
              Poista rajaukset
            </button>
          )}
        </>
      )}
    </div>
  );
  const empty = (
    <div className="empty">
      <Search />
      <strong>
        {onlySaved && !saved.length
          ? "Ei tallennettuja hankkeita"
          : "Ei hakutuloksia"}
      </strong>
      <button className="control" onClick={reset}>
        Tyhjennä rajaukset
      </button>
    </div>
  );
  return (
    <div className="app">
      <header>
        <button
          className="brand"
          onClick={() => {
            go(0);
            reset();
            setFocus({ home: true });
          }}
        >
          <img src="./bharat.svg" alt="" />
          Bharat Tracker
        </button>
        <div className="menubar">
          {Object.entries(menus).map(([key, rows]) => (
            <MenuBox
              key={key}
              title={key}
              rows={rows}
              menu={menu}
              setMenu={setMenu}
            />
          ))}
        </div>
        <div className="header-end">
          <button
            className="sources"
            onClick={() => open({ type: "feed" })}
            title="Lähdepäivitykset"
          >
            <i className={feed.state} />
            {feed.state === "offline" ? "Paikallinen" : "Päivitykset"}
          </button>
          <Clock />
          <button
            className="theme-toggle"
            title={dark ? "Vaihda vaaleaan tilaan" : "Vaihda tummaan tilaan"}
            aria-label={
              dark ? "Vaihda vaaleaan tilaan" : "Vaihda tummaan tilaan"
            }
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            title="Ohje ja tietolähteet"
            onClick={() => open({ type: "help" })}
          >
            <Info />
          </button>
        </div>
      </header>
      <div className="toolbar">
        <button
          className="side-toggle"
          title="Näytä tai piilota hankeluettelo"
          onClick={() => {
            if (innerWidth <= 780) {
              setSide(true);
              setMobile(!mobile);
            } else setSide(!side);
            if (tab !== 0) go(0);
          }}
        >
          <PanelLeft />
        </button>
        <nav>
          {views.map((name, i) => {
            const Icon = viewIcons[i];
            return (
              <button
                key={name}
                onClick={() => go(i)}
                aria-pressed={tab === i}
                title={name + " (" + (i + 1) + ")"}
              >
                <Icon />
                {name}
              </button>
            );
          })}
        </nav>
        <i />
        <button
          title="Vain tallennetut"
          className="saved"
          aria-pressed={onlySaved}
          onClick={showSaved}
        >
          <Bookmark />
          <span>
            Tallennetut{saved.length ? " (" + saved.length + ")" : ""}
          </span>
        </button>
        <i />
        <button
          className="fit"
          title="Sovita kartta tuloksiin"
          onClick={() => mapCommand("fit")}
          disabled={!items.length}
        >
          <SquareDashed />
          <span>Sovita</span>
        </button>
        <MenuBox
          title="Karttatasot"
          icon={Layers}
          rows={layerRows}
          id="layers"
          menu={menu}
          setMenu={setMenu}
        />
        <button
          title="Mittaa etäisyys (M)"
          onClick={toggleMeasure}
          aria-pressed={measure}
        >
          <Ruler />
          <span>Mittaa</span>
        </button>
        <div className="right" />
        <button
          className="compare"
          title="Vertaa hankkeita (V)"
          onClick={() => open({ type: "comparison" })}
        >
          <GitCompareArrows />
          <span>Vertaa</span>
          {compare.length > 0 && <b>{compare.length}</b>}
        </button>
        <i />
        <button
          className="export"
          title="Vie rajatut hankkeet CSV-tiedostoon"
          disabled={!items.length}
          onClick={() => exportCsv(items)}
        >
          <Download />
          <span>Vie CSV</span>
        </button>
      </div>
      <main>
        {tab === 0 && side && (
          <aside
            style={{ "--width": width + "px" }}
            className={mobile ? "shown" : ""}
          >
            <div className="list-heading">
              <h2>Hankkeet</h2>
              <b>{items.length}</b>
              <button
                title="Järjestä nimen mukaan"
                aria-pressed={sort.field === 0}
                className="right"
                onClick={() => order(0)}
              >
                <SortIcon field={0} sort={sort} />
              </button>
              <button
                title="Piilota sivupalkki"
                onClick={() => {
                  setSide(false);
                  setMobile(false);
                }}
              >
                <X />
              </button>
            </div>
            {filters}
            <div className="list" ref={list}>
              {items.map((p) => (
                <article
                  className={focus?.id === p.id ? "row selected" : "row"}
                  key={p.id}
                  onMouseEnter={() => setHover(p.id)}
                  onMouseLeave={() => setHover(null)}
                >
                  <button className="row-body" onClick={() => details(p)}>
                    <img alt="" src={image(p.photo)} />
                    <span>
                      <b title={p.name}>{p.name}</b>
                      <small title={p.location}>{p.location}</small>
                      <Phase p={p} />
                    </span>
                  </button>
                  <div className="row-actions">
                    <Save
                      active={saved.includes(p.id)}
                      onClick={() => toggle(p.id)}
                    />
                    <button
                      className="target"
                      title="Paikanna kartalla"
                      onClick={() => {
                        setMobile(false);
                        setFocus({ ...p });
                      }}
                    >
                      <Crosshair />
                    </button>
                  </div>
                </article>
              ))}
              {!items.length && empty}
            </div>
            <div
              className="resize"
              title="Muuta leveyttä vetämällä"
              onPointerDown={(e) =>
                e.currentTarget.setPointerCapture(e.pointerId)
              }
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId))
                  setWidth(Math.min(520, Math.max(300, e.clientX)));
              }}
              onPointerUp={() => save("sidebar", width)}
              onDoubleClick={() => {
                setWidth(345);
                save("sidebar", 345);
              }}
            />
          </aside>
        )}
        {tab === 0 && (
          <button
            className="small-list mapbox"
            onClick={() => {
              setMobile(true);
              setSide(true);
            }}
          >
            <List /> Hankkeet · {items.length}
          </button>
        )}
        <IndiaMap
          items={items}
          hover={hover}
          type={type}
          choose={setType}
          details={details}
          focus={focus}
          active={tab === 0}
          api={api}
          options={options}
          change={change}
          measure={measure}
          setMeasure={setMeasure}
          onCursor={setCursor}
          reset={reset}
        />
        {tab !== 0 && (
          <section className="directory">
            <div className="directory-top">
              <h1>
                {views[tab]}{" "}
                <small>
                  {tab === 2
                    ? directory.length
                    : tab === 3
                      ? agencyDirectory.length
                      : items.length}
                </small>
              </h1>
              {filters}
            </div>
            {tab === 1 ? (
              <div className="data-wrap">
                <table className="datatable">
                  <thead>
                    <tr>
                      {columns.map(([label], i) => (
                        <th key={label}>
                          <button onClick={() => order(i)}>
                            {label}
                            <SortIcon sort={sort} field={i} />
                          </button>
                        </th>
                      ))}
                      <th>Työkalut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((p) => {
                      const Icon = icons[p.category];
                      return (
                        <tr key={p.id} onClick={() => details(p)}>
                          <td>
                            <button className="table-project">
                              <img alt="" src={image(p.photo)} />
                              {p.name}
                            </button>
                          </td>
                          <td>{p.location}</td>
                          <td>
                            <span className="category">
                              <Icon color={colors[p.category]} />
                              {categories[p.category]}
                            </span>
                          </td>
                          <td>
                            <Phase p={p} />
                          </td>
                          <td>{p.metric}</td>
                          <td>{p.cost || "—"}</td>
                          <td>{p.agency}</td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <div className="table-actions">
                              <Save
                                active={saved.includes(p.id)}
                                onClick={() => toggle(p.id)}
                              />
                              <button
                                onClick={() => locate(p)}
                                title="Paikanna kartalla"
                              >
                                <Crosshair />
                              </button>
                              <button
                                aria-pressed={compare.includes(p.id)}
                                disabled={
                                  compare.length >= 3 && !compare.includes(p.id)
                                }
                                onClick={() => addToComparison(p.id)}
                                title="Lisää tai poista vertailusta"
                              >
                                <GitCompareArrows />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!items.length && empty}
              </div>
            ) : tab === 2 ? (
              <div className="data-wrap">
                <div className="people-list">
                  {directory.map((id) => (
                    <button
                      key={id}
                      className="person-row"
                      onClick={() => open({ type: "person", id })}
                    >
                      <Portrait id={id} />
                      <span>
                        <b>{people[id][0]}</b>
                        <small>{people[id][1]}</small>
                        <span>
                          {linksFor(id).length}{" "}
                          {linksFor(id).length === 1 ? "hanke" : "hanketta"}
                        </span>
                      </span>
                      <ChevronRight />
                    </button>
                  ))}
                </div>
                {!directory.length && empty}
              </div>
            ) : (
              <div className="data-wrap">
                <div className="people-list">
                  {agencyDirectory.map((name) => {
                    const related = projects.filter((p) => p.agency === name);
                    const typeNames = [
                      ...new Set(related.map((p) => categories[p.category])),
                    ].join(" · ");
                    return (
                      <button
                        key={name}
                        className="agency-row"
                        onClick={() => showAgency(name)}
                      >
                        <span className="agency-symbol">
                          <Building2 />
                        </span>
                        <span>
                          <b>{name}</b>
                          <small>{typeNames}</small>
                          <span>
                            {related.length}{" "}
                            {related.length === 1 ? "hanke" : "hanketta"}
                          </span>
                        </span>
                        <ChevronRight />
                      </button>
                    );
                  })}
                </div>
                {!agencyDirectory.length && empty}
              </div>
            )}
          </section>
        )}
      </main>
      <Status
        feed={feed}
        items={items}
        cursor={cursor}
        measure={measure}
        tab={tab}
        count={tab === 2 ? directory.length : agencyDirectory.length}
      />
      {panels.map((panel, i) => (
        <Window key={panel.key} panel={panel} model={model} back={i > 0} />
      ))}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
