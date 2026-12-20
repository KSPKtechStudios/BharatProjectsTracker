import { unread } from "./Monitor";
import React, {
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Calculator,
  ChartNoAxesColumn,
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
  Globe2,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import IndiaMap, { coords, icons } from "./Map";
import {
  migrateBookmarks,
  projects,
  categories,
  phases,
  colors,
  wiki,
  projectCode,
} from "./projects";
import { people } from "./people";
import { useFeed, read, save } from "./feed";
import { image } from "./photos";
import { Window, Phase, Save, Portrait } from "./Windows";
import "./style.css";
import "./workstation.css";
import "./register.css";
import { translate as t, languageNames } from "./i18n";
import { initialsForAgency, logoForAgency } from "./agencies";

const defaultSidebarWidth = 366;
const views = ["Kartta", "Hanketaulukko", "Henkilöt", "Yhtiöt ja urakoitsijat"];
const viewIcons = [MapIcon, Table2, Users, Building2];
const defaultLayers = {
  leads: false,
  borders: true,
  names: true,
  highway: true,
  railway: false,
  power: false,
  routes: true,
  road: true,
  rail: true,
  legend: true,
  street: false,
};
const layerNames = {
  leads: "Hanke-ehdokkaat",
  borders: "Osavaltioiden rajat",
  names: "Paikannimet",
  highway: "Päätiet",
  railway: "Rataverkko",
  power: "Sähkölinjat",
  routes: "Hankeosuudet",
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
  ["ID", projectCode],
  ["Hanke", (p) => p.name],
  ["Alue", (p) => p.location],
  ["Tyyppi", (p) => categories[p.category]],
  ["Tila", (p) => phases[p.phase]],
  ["Laajuus", (p) => p.metric],
  ["Kustannusarvio", (p) => p.cost || ""],
  ["Toteuttaja", (p) => p.agency],
];
const nameColumn = columns.findIndex(([label]) => label === "Hanke");
function writeCsv(items, tr) {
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
    csv.map(([label]) => tr(label)),
    ...items.map((p) => csv.map(([, get]) => tr(get(p)))),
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
  link.download = "Bharat-" + tr("Hankkeet") + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
function Clock({ tr }) {
  const [now, set] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => set(new Date()), 10000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="clock" title={tr("Intian paikallisaika")}>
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
function MenuBox({
  title,
  icon: Icon,
  rows,
  menu,
  setMenu,
  language,
  id = title,
}) {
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
        title={t(title, language)}
        onClick={() => setMenu(active ? null : id)}
      >
        {Icon && <Icon />}
        <span>{t(title, language)}</span>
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
                {t(label, language)}
                <kbd>{short}</kbd>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
function Select({ label, options, value, set, language }) {
  return (
    <label className="select">
      <span>
        {value === -1 ? t(label, language) : t(options[value], language)}
      </span>
      <ChevronDown />
      <select
        value={value}
        aria-label={t(label, language)}
        onChange={(e) => set(+e.target.value)}
      >
        <option value={-1}>{t(label, language)}</option>
        {options.map((name, i) => (
          <option key={i} value={i}>
            {t(name, language)}
          </option>
        ))}
      </select>
    </label>
  );
}
function Status({ feed, items, cursor, measure, tab, count, language }) {
  return (
    <footer className="status">
      <span>
        <i className={feed.state} />
        {feed.state === "offline"
          ? t("Paikallinen aineisto", language)
          : feed.state === "ready"
            ? feed.count + " " + t("lähdettä tarkistettu", language)
            : t("Haetaan lähteitä…", language)}
      </span>
      <span>
        {tab === 2
          ? count + " " + t("henkilöä", language)
          : tab === 3
            ? count + " " + t("toteuttajaa", language)
            : items.length +
              " / " +
              projects.length +
              " " +
              t("hanketta", language)}
      </span>
      {tab === 0 && (
        <>
          <span className="status-hint">
            {measure
              ? t(
                  "Mittaustila · Valitse pisteet kartalta · Esc lopettaa",
                  language,
                )
              : t("Valitse hanke kartalta tai luettelosta", language)}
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
  const [language, setLanguage] = useState(() => {
    // Previous releases wrote "fi" on startup even without a user choice.
    const legacy = read("language", "en");
    const saved = read("bharat:language", legacy === "fi" ? "en" : legacy);
    return Object.hasOwn(languageNames, saved) ? saved : "en";
  });
  const tr = (value) => t(value, language);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = "Bharat Tracker • " + tr("Intian suurhankkeet");
  }, [language]);
  const exportCsv = (items) => writeCsv(items, tr);
  const [tab, setTab] = useState(0),
    [q, setQ] = useState(""),
    [personQ, setPersonQ] = useState("");
  const [type, setType] = useState(-1),
    [status, setStatus] = useState(-1),
    [onlySaved, setOnlySaved] = useState(false);
  const [group, setGroup] = useState(null),
    [saved, setSaved] = useState(() => migrateBookmarks(read("bookmarks", [])));
  const [thumbnails, setThumbnails] = useState(false);
  const [sort, setSort] = useState({ field: -1, descending: false }),
    [compare, setCompare] = useState([]);
  const [side, setSide] = useState(true),
    [width, setWidth] = useState(() => read("sidebar", defaultSidebarWidth));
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
        name: language === "fi" ? p.name : tr(p.title) || p.name,
        summary: tr(p.summary),
        metric: tr(p.metric),
        caption: tr(p.caption),
        location: p.location.split(" · ").map(tr).join(" · "),
        cost: p.cost
          ?.replace("mrd.", tr("mrd."))
          .replace("1. vaihe", tr("1. vaihe")),
        links: Object.fromEntries(
          Object.entries(p.links).map(([k, v]) => [k, tr(v)]),
        ),
        phase: feed.items[p.id]?.phase ?? p.phase,
      })),
    [feed.items, language],
  );
  const items = useMemo(() => {
    const words = searchText(
      q.replace(/\bbpt[- ]?(\d+)\b/gi, (_, n) => "bpt" + n.padStart(3, "0")),
    )
      .trim()
      .split(/\s+/);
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
          projectCode(p).replace("-", ""),
          p.name,
          p.title,
          p.location,
          p.agency,
          initialsForAgency(p.agency),
          tr(categories[p.category]),
          tr(phases[p.phase]),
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
          columns[sort.field][0] === "Kustannusarvio"
            ? parseFloat(x.replaceAll(" ", "").replace(",", ".")) -
              parseFloat(y.replaceAll(" ", "").replace(",", "."))
            : x.localeCompare(y, language, { numeric: true });
        return delta * (sort.descending ? -1 : 1);
      });
    }
    return rows;
  }, [all, group, q, onlySaved, saved, type, status, sort]);
  const directory = personIds.filter((id) =>
    searchText(
      [
        ...people[id],
        tr(people[id][1]),
        ...all.filter((p) => p.links[id]).map((p) => p.name),
      ].join(" "),
    ).includes(searchText(personQ.trim())),
  );
  const agencies = [...new Set(projects.map((p) => p.agency))].sort((a, b) =>
    a.localeCompare(b, "fi"),
  );
  const agencyDirectory = agencies.filter((name) =>
    searchText(
      name +
        " " +
        initialsForAgency(name) +
        " " +
        all
          .filter((p) => p.agency === name)
          .map((p) => p.name + " " + p.title + " " + p.location)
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
  function showGroup(rows, label = "Vertailu", circle) {
    go(0);
    reset();
    setSide(true);
    setPanels([]);
    setGroup({ ids: rows.map((p) => p.id), label });
    setFocus({ list: rows, circle });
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
      if (["1", "2", "3", "4"].includes(e.key)) {
        go(+e.key - 1);
        return;
      }
      if (e.key === "5") open({ type: "feed" });
      if (e.key.toLowerCase() === "v") open({ type: "comparison" });
      if (e.key.toLowerCase() === "m") toggleMeasure();
      if (tab === 0 && ["[", "]"].includes(e.key)) {
        e.preventDefault();
        api.current.navigate(e.key === "[" ? -1 : 1);
      }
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
      options.street && ["borders", "names"].includes(k),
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
      ["Hankeseuranta", () => open({ type: "feed" }), RefreshCw, "5"],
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
      ["Funktiolaskin", () => open({ type: "calculator" }), Calculator],
      [
        "Kustannukset ja rakentamistahti",
        () => open({ type: "stats" }),
        ChartNoAxesColumn,
      ],
      null,
      ["Hankeseuranta", () => open({ type: "feed" }), RefreshCw, "5"],
      ["Hanke-ehdokkaat", () => open({ type: "feed", tab: 2 }), Search],
      [
        "Kustannusarviot",
        () => open({ type: "feed", tab: 3 }),
        FileSpreadsheet,
      ],
      null,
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
    inRegister: tab === 1,
    open,
    close,
    all,
    items,
    details,
    locate,
    showGroup,
    locateLead(p) {
      go(0);
      reset();
      setPanels([]);
      change("leads", true);
      setFocus({ point: p.point, lead: p.pageid });
    },
    byPerson,
    showAgency,
    feed,
    saved,
    toggle,
    compare,
    addToComparison,
    exportCsv,
    language,
  };
  const notifications = unread(feed, saved);
  const filtered = !!(q || type !== -1 || status !== -1 || group || onlySaved);
  const search = (
    <label className="search">
      <Search />
      <input
        ref={input}
        value={tab === 2 ? personQ : q}
        onChange={(e) => (tab === 2 ? setPersonQ : setQ)(e.target.value)}
        placeholder={tr(
          tab === 2
            ? "Hae henkilöä tai hanketta"
            : tab === 3
              ? "Hae toteuttajaa tai hanketta"
              : "Hae hanketta tai sijaintia",
        )}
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
          title={tr("Tyhjennä haku")}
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
              language={language}
            />
            <Select
              label="Kaikki tilat"
              value={status}
              set={setStatus}
              options={phases}
              language={language}
            />
          </div>
          {group && (
            <button className="group-filter" onClick={() => reset()}>
              {tr(group.label)}
              <X />
            </button>
          )}
          {filtered && (
            <button className="reset" onClick={reset}>
              {tr("Poista rajaukset")}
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
          ? tr("Ei tallennettuja hankkeita")
          : tr("Ei hakutuloksia")}
      </strong>
      <button className="control" onClick={reset}>
        {tr("Tyhjennä rajaukset")}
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
              language={language}
            />
          ))}
        </div>
        <div className="header-end">
          <button
            className="sources"
            onClick={() => open({ type: "feed" })}
            title={tr("Hankeseuranta") + " (5)"}
          >
            <i className={feed.state} />
            {tr("Seuranta")}
            {notifications > 0 && (
              <b className="monitor-count">{notifications}</b>
            )}
          </button>
          <Clock tr={tr} />
          <label className="language-select" title={tr("Vaihda kieltä")}>
            <span>{tr("Kieli")}</span>
            <select
              value={language}
              aria-label={tr("Kieli")}
              onChange={(e) => {
                save("bharat:language", e.target.value);
                setLanguage(e.target.value);
              }}
            >
              {Object.entries(languageNames).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <button
            title={tr("Ohje ja tietolähteet")}
            onClick={() => open({ type: "help" })}
          >
            <Info />
          </button>
        </div>
      </header>
      <div className="toolbar">
        <button
          className="side-toggle"
          title={tr("Näytä tai piilota hankeluettelo")}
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
                title={tr(name) + " (" + (i + 1) + ")"}
              >
                <Icon />
                {tr(name)}
              </button>
            );
          })}
        </nav>
        <i />
        <button
          title={tr("Vain tallennetut")}
          className="saved"
          aria-pressed={onlySaved}
          onClick={showSaved}
        >
          <Bookmark />
          <span>
            {tr("Tallennetut")}
            {saved.length ? " (" + saved.length + ")" : ""}
          </span>
        </button>
        <i />
        <button
          className="fit"
          title={tr("Sovita tuloksiin")}
          onClick={() => mapCommand("fit")}
          disabled={!items.length}
        >
          <SquareDashed />
          <span>{tr("Sovita")}</span>
        </button>
        <MenuBox
          title="Karttatasot"
          icon={Layers}
          rows={layerRows}
          id="layers"
          menu={menu}
          setMenu={setMenu}
          language={language}
        />
        <button
          title={tr("Mittaa etäisyys") + " (M)"}
          onClick={toggleMeasure}
          aria-pressed={measure}
        >
          <Ruler />
          <span>{tr("Mittaa")}</span>
        </button>
        <div className="right" />
        <button
          className="compare"
          title={tr("Vertaa hankkeita") + " (V)"}
          onClick={() => open({ type: "comparison" })}
        >
          <GitCompareArrows />
          <span>{tr("Vertaa")}</span>
          {compare.length > 0 && <b>{compare.length}</b>}
        </button>
        <i />
        <button
          className="export"
          title={tr("Vie rajatut hankkeet CSV-tiedostoon")}
          disabled={!items.length}
          onClick={() => exportCsv(items)}
        >
          <Download />
          <span>{tr("Vie CSV")}</span>
        </button>
      </div>
      <main>
        {tab === 0 && side && (
          <aside
            style={{ "--width": width + "px" }}
            className={mobile ? "shown" : ""}
          >
            <div className="list-heading">
              <h2>{tr("Hankkeet")}</h2>
              <b>{items.length}</b>
              <button
                title={tr("Järjestä nimen mukaan")}
                aria-pressed={sort.field === nameColumn}
                className="right"
                onClick={() => order(nameColumn)}
              >
                <SortIcon field={nameColumn} sort={sort} />
              </button>
              <button
                title={tr("Piilota sivupalkki")}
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
                    <img alt="" loading="lazy" src={image(p.photo)} />
                    <span>
                      <b title={p.name}>{p.name}</b>
                      <small title={p.location}>{p.location}</small>
                      <span className="row-meta">
                        <Phase p={p} language={language} />
                        <code>{projectCode(p)}</code>
                      </span>
                    </span>
                  </button>
                  <div className="row-actions">
                    <Save
                      active={saved.includes(p.id)}
                      onClick={() => toggle(p.id)}
                      language={language}
                    />
                    <button
                      className="target"
                      title={tr("Paikanna kartalla")}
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
              title={tr("Muuta leveyttä vetämällä")}
              onPointerDown={(e) =>
                e.currentTarget.setPointerCapture(e.pointerId)
              }
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId))
                  setWidth(Math.min(520, Math.max(300, e.clientX)));
              }}
              onPointerUp={() => save("sidebar", width)}
              onDoubleClick={() => {
                setWidth(defaultSidebarWidth);
                save("sidebar", defaultSidebarWidth);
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
            <List /> {tr("Hankkeet")} · {items.length}
          </button>
        )}
        <IndiaMap
          candidates={feed.candidates}
          open={open}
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
          language={language}
        />
        {tab !== 0 && (
          <section className={tab === 1 ? "directory register" : "directory"}>
            {tab === 1 ? (
              <>
                <div className="register-caption">
                  <Table2 aria-hidden="true" />
                  <h1>{tr("Hankerekisteri")}</h1>
                  <span>
                    {items.length} / {projects.length}
                  </span>
                  <button
                    onClick={() => go(0)}
                    title={tr("Takaisin kartalle")}
                    aria-label={tr("Takaisin kartalle")}
                  >
                    <X />
                  </button>
                </div>
                <div className="directory-top">
                  {filters}
                  <label className="thumbnail-toggle">
                    <input
                      type="checkbox"
                      checked={thumbnails}
                      onChange={(e) => setThumbnails(e.target.checked)}
                    />
                    {tr("Pienoiskuvat")}
                  </label>
                </div>
              </>
            ) : (
              <div className="directory-top">
                <h1>
                  {tr(views[tab])}{" "}
                  <small>
                    {tab === 2 ? directory.length : agencyDirectory.length}
                  </small>
                </h1>
                {filters}
              </div>
            )}
            {tab === 1 ? (
              <div className="data-wrap">
                <table className="datatable">
                  <thead>
                    <tr>
                      {columns.map(([label], i) => (
                        <th
                          key={label}
                          scope="col"
                          aria-sort={
                            sort.field === i
                              ? sort.descending
                                ? "descending"
                                : "ascending"
                              : undefined
                          }
                        >
                          <button onClick={() => order(i)}>
                            {tr(label)}
                            <SortIcon sort={sort} field={i} />
                          </button>
                        </th>
                      ))}
                      <th>{tr("Työkalut")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((p) => {
                      const Icon = icons[p.category];
                      return (
                        <tr key={p.id} onClick={() => details(p)}>
                          <td>
                            <code>{projectCode(p)}</code>
                          </td>
                          <td>
                            <button className="table-project">
                              {thumbnails && (
                                <img
                                  alt=""
                                  loading="lazy"
                                  src={image(p.photo)}
                                />
                              )}
                              {p.name}
                            </button>
                          </td>
                          <td>{p.location}</td>
                          <td>
                            <span className="category">
                              <Icon color={colors[p.category]} />
                              {tr(categories[p.category])}
                            </span>
                          </td>
                          <td>
                            <Phase p={p} language={language} />
                          </td>
                          <td>{p.metric}</td>
                          <td>{p.cost || "—"}</td>
                          <td>{p.agency}</td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <div className="table-actions">
                              <Save
                                active={saved.includes(p.id)}
                                onClick={() => toggle(p.id)}
                                language={language}
                              />
                              <button
                                onClick={() => locate(p)}
                                title={tr("Paikanna kartalla")}
                              >
                                <Crosshair />
                              </button>
                              <button
                                aria-pressed={compare.includes(p.id)}
                                disabled={
                                  compare.length >= 3 && !compare.includes(p.id)
                                }
                                onClick={() => addToComparison(p.id)}
                                title={tr("Lisää tai poista vertailusta")}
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
                        <small>{tr(people[id][1])}</small>
                        <span>
                          {linksFor(id).length}{" "}
                          {tr(linksFor(id).length === 1 ? "hanke" : "hanketta")}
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
                    const logo = logoForAgency(name);
                    const typeNames = [
                      ...new Set(
                        related.map((p) => t(categories[p.category], language)),
                      ),
                    ].join(" · ");
                    return (
                      <button
                        key={name}
                        className="agency-row"
                        onClick={() => showAgency(name)}
                      >
                        <span className="agency-symbol" data-logo={logo}>
                          {logo ? (
                            <img
                              src={
                                globalThis.bharatLogos?.[logo] ||
                                "./logos/" + logo + ".png"
                              }
                              alt={name}
                            />
                          ) : (
                            <b>{initialsForAgency(name)}</b>
                          )}
                        </span>
                        <span>
                          <b>
                            {name}
                            {name === "National Highways Authority of India"
                              ? " (NHAI)"
                              : ""}
                          </b>
                          <small>{typeNames}</small>
                          <span>
                            {related.length}{" "}
                            {t(
                              related.length === 1 ? "hanke" : "hanketta",
                              language,
                            )}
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
        language={language}
      />
      {panels.map((panel, i) => (
        <Window key={panel.key} panel={panel} model={model} back={i > 0} />
      ))}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
