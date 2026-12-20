import { Analysis } from "./Engineering";
import React, { useLayoutEffect, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  FileText,
  GitCompareArrows,
  Images,
  Info,
  MapPin,
  Maximize2,
  Minimize2,
  Printer,
  RefreshCw,
  Search,
  Square,
  UserRound,
  Building2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  categories,
  phases,
  colors,
  reviewed,
  wiki,
  gallery,
  captions,
} from "./projects";
import { specifications } from "./specs";
import { people, histories } from "./people";
import credits from "./credits.json";
import { Locator, coords, distance, km, icons } from "./Map";

import { image } from "./photos";
import { translate as t } from "./i18n";
import { initialsForAgency, logoForAgency, logoCredits } from "./agencies";
const format = (time, language) =>
  new Date(time).toLocaleString(language, {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const diff = (entry) =>
  "https://en.wikipedia.org/w/index.php?diff=" + entry.revision;
export function External({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={14} />
    </a>
  );
}
export function Save({ active, onClick, language = "fi" }) {
  const label = t(active ? "Poista tallennus" : "Tallenna hanke", language);
  return (
    <button
      className="save"
      aria-pressed={active}
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Bookmark fill={active ? "currentColor" : "none"} />
    </button>
  );
}
export function Phase({ p, language = "fi" }) {
  return (
    <span className={"phase phase" + p.phase}>
      {t(phases[p.phase], language)}
    </span>
  );
}
export function Portrait({ id }) {
  return credits[id] ? (
    <img src={image(id)} alt={people[id][0]} />
  ) : (
    <span className="initials" aria-label={people[id][0]}>
      BD
    </span>
  );
}
function Credit({ id }) {
  if (!credits[id]) return null;

  const [author, license, url, link] = credits[id];
  return (
    <small className="credit">
      <a href={url} target="_blank" rel="noreferrer">
        {author || "Wikimedia Commons"}
      </a>{" "}
      ·{" "}
      {link ? (
        <a
          href={link.replace("http:", "https:")}
          target="_blank"
          rel="noreferrer"
        >
          {license}
        </a>
      ) : (
        license
      )}
    </small>
  );
}

const frames = {
  project: ["Hanketiedot", FileText],
  person: ["Henkilöprofiili", UserRound],
  agency: ["Toteuttajaprofiili", Building2],
  gallery: ["Kuvagalleria", Images],
  comparison: ["Hankevertailu", GitCompareArrows],
  feed: ["Lähdepäivitykset", RefreshCw],
  help: ["Ohje ja tietolähteet", Info],
};
export function WindowFrame({
  type,
  name,
  close,
  back,
  children,
  language = "fi",
}) {
  const ref = useRef(null),
    drag = useRef(null);
  const [max, setMax] = useState(false);
  const tr = (value) => t(value, language);
  const [title, Icon] = frames[type];
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const reset = () => {
      dialog.style.left = "";
      dialog.style.top = "";
      dialog.style.margin = "";
    };
    window.addEventListener("resize", reset);
    return () => {
      window.removeEventListener("resize", reset);
      dialog.close();
    };
  }, []);
  function start(e) {
    if (max || e.target.closest("button") || e.button !== 0) return;
    const { left, top } = ref.current.getBoundingClientRect();
    drag.current = { dx: e.clientX - left, dy: e.clientY - top };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!drag.current) return;
    const el = ref.current;
    const x = Math.max(
      0,
      Math.min(innerWidth - el.offsetWidth, e.clientX - drag.current.dx),
    );
    const y = Math.max(
      0,
      Math.min(innerHeight - el.offsetHeight, e.clientY - drag.current.dy),
    );
    Object.assign(el.style, { left: x + "px", top: y + "px", margin: "0" });
  }
  return (
    <dialog
      ref={ref}
      aria-label={t(title, language)}
      className={"window " + type + (max ? " maximized" : "")}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="window-body">
        <div
          className="titlebar"
          onPointerDown={start}
          onPointerMove={move}
          onLostPointerCapture={() => (drag.current = null)}
          onDoubleClick={(e) => {
            if (!e.target.closest("button")) setMax(!max);
          }}
        >
          {back && (
            <button title={tr("Takaisin")} onClick={close}>
              <ArrowLeft />
            </button>
          )}
          <Icon />
          <b>
            {t(title, language)}
            {name && "   /   " + name}
          </b>
          <button
            title={tr(max ? "Palauta" : "Suurenna ikkuna")}
            onClick={() => setMax(!max)}
          >
            {max ? <Minimize2 /> : <Square />}
          </button>
          <button className="close" title={tr("Sulje (Esc)")} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function Photos({ p, index, setIndex, full, open, language }) {
  const tr = (value) => t(value, language);
  const photos = [p.photo, ...(gallery[p.id] || [])];
  const id = photos[index],
    label = (index === 0 ? p.caption : tr(captions[id])) || p.name;
  const [zoom, setZoom] = useState(false);
  const mult = photos.length > 1;
  const next = (step) => {
    setIndex((index + step + photos.length) % photos.length);
    setZoom(false);
  };
  useEffect(() => {
    function key(e) {
      if (!full || !mult) return;
      if (e.key === "ArrowLeft") next(-1);
      if (e.key === "ArrowRight") next(1);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <div className={"photos" + (full ? " viewer" : "")}>
      <div className="photoframe">
        <button
          className={"big-photo" + (zoom ? " zoomed" : "")}
          onClick={() =>
            full ? setZoom(!zoom) : open({ type: "gallery", id: p.id, index })
          }
          title={tr(full ? "Muuta suurennusta" : "Avaa kuvagalleria")}
        >
          <img alt={label} src={image(id)} />
          <span>{full ? zoom ? <ZoomOut /> : <ZoomIn /> : <Maximize2 />}</span>
        </button>
        {mult && (
          <>
            <button
              className="previous"
              title={tr("Edellinen kuva")}
              onClick={() => next(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="next"
              title={tr("Seuraava kuva")}
              onClick={() => next(1)}
            >
              <ChevronRight />
            </button>
            <small>
              {index + 1} / {photos.length}
            </small>
          </>
        )}
      </div>
      {mult && (
        <div className="thumbnails">
          {photos.map((key, i) => (
            <button
              key={key}
              title={tr("Kuva") + " " + (i + 1)}
              aria-pressed={i === index}
              onClick={() => {
                setIndex(i);
                setZoom(false);
              }}
            >
              <img src={image(key)} alt="" />
            </button>
          ))}
        </div>
      )}
      <div className="description">
        {label}
        <Credit id={id} />
      </div>
    </div>
  );
}
function Gallery({ p, index, open, language }) {
  const [pos, set] = useState(index);
  return (
    <Photos
      language={language}
      p={p}
      index={pos}
      setIndex={set}
      full
      open={open}
    />
  );
}
function CopyCoords({ point, tr }) {
  const [copied, set] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(point.join(", "));
      set(true);
      setTimeout(() => set(false), 1800);
    } catch {
      window.prompt(tr("Kopioi koordinaatit"), point.join(", "));
    }
  }
  return (
    <button className="coords" title={tr("Kopioi koordinaatit")} onClick={copy}>
      {coords(point)} {copied ? <Check /> : <Copy />}
    </button>
  );
}
function Project({ p, model }) {
  const tr = (value) => t(value, model.language);
  const {
    open,
    details,
    all,
    locate,
    feed,
    saved,
    toggle,
    compare,
    addToComparison,
  } = model;
  const [index, set] = useState(0);
  const Icon = icons[p.category],
    entry = feed.items[p.id];
  const nearest = all
    .filter((a) => a.id !== p.id)
    .sort((a, b) => distance(a.point, p.point) - distance(b.point, p.point))
    .slice(0, 3);
  const included = compare.includes(p.id),
    maxed = !included && compare.length >= 3;
  return (
    <>
      <div className="win-scroll">
        <div className="project-title">
          <div>
            <div className="eyebrow">
              <Icon color={colors[p.category]} />
              {tr(categories[p.category])}
              <i /> <Phase p={p} language={model.language} />
            </div>
            <h1>{p.name}</h1>
            <span className="location">
              <MapPin />
              {p.location}
            </span>
          </div>
          <div className="actiongroup">
            <Save
              active={saved.includes(p.id)}
              onClick={() => toggle(p.id)}
              language={model.language}
            />
            <button
              className="control"
              disabled={maxed}
              aria-pressed={included}
              onClick={() => {
                if (!included) addToComparison(p.id);
                open({ type: "comparison" });
              }}
            >
              <GitCompareArrows />
              {included
                ? tr("Avaa vertailu")
                : maxed
                  ? tr("Vertailu täynnä")
                  : tr("Vertaa")}
            </button>
            <button className="control primary" onClick={() => locate(p)}>
              <Crosshair />
              {tr("Näytä kartalla")}
            </button>
          </div>
        </div>
        <div className="project-grid">
          <section>
            <Photos
              language={model.language}
              p={p}
              index={index}
              setIndex={set}
              open={open}
            />
            <h3>{tr("Avainhenkilöt")}</h3>
            {!Object.keys(p.links).length && (
              <p>
                {tr("Henkilöiden rooleja ei ole vahvistettu lähteistä.")}{" "}
                {tr("Toteuttaja")} · {p.agency}.
              </p>
            )}
            {Object.entries(p.links).map(([id, role]) => (
              <button
                className="assoc"
                key={id}
                onClick={() => open({ type: "person", id })}
              >
                <Portrait id={id} />
                <span>
                  <b>{people[id][0]}</b>
                  <small>{role}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
          </section>
          <section className="specs">
            <p>{p.summary}</p>
            <h3>{tr("Tekniset tiedot")}</h3>
            <dl>
              {[
                ["Laajuus", p.metric],
                ...specifications(p),
                ["Toteuttaja / omistaja", p.agency],
                ["Kustannusarvio", p.cost],
                [
                  "Tilan lähde",
                  entry?.phase !== undefined
                    ? "Wikipedia · tietolaatikko"
                    : tr("Hankekooste") + " " + reviewed,
                ],
              ].map(
                ([k, v]) =>
                  v && (
                    <div key={k}>
                      <dt>{tr(k)}</dt>
                      <dd>
                        {k === "Toteuttaja / omistaja" ? (
                          <button
                            className="agency-link"
                            onClick={() => open({ type: "agency", id: v })}
                          >
                            {v}
                            <ChevronRight />
                          </button>
                        ) : (
                          tr(v)
                        )}
                      </dd>
                    </div>
                  ),
              )}
            </dl>
            <div className="map-title">
              <h3>{tr("Sijainti")}</h3>
              <CopyCoords tr={tr} point={p.point} />
            </div>
            <Analysis p={p} model={model} />
            <Locator language={model.language} project={p} />
            {p.route && (
              <small>{tr("Karttaviiva kuvaa reitin suuntaa antavasti.")}</small>
            )}
            <details>
              <summary>{tr("Lähimmät hankkeet")}</summary>
              {nearest.map((o) => (
                <button key={o.id} className="near" onClick={() => details(o)}>
                  {o.name}
                  <span>{km(distance(p.point, o.point))}</span>
                </button>
              ))}
            </details>
          </section>
        </div>
      </div>
      <div className="win-foot">
        <span>{tr("Lähteet")}</span>
        {p.official && (
          <External href={p.official}>{tr("Virallinen sivu")}</External>
        )}
        <External href={wiki(p.title)}>{tr("Wikipedia")}</External>
        {entry && (
          <External href={diff(entry)}>
            {tr("Muokkaus")} {format(entry.timestamp, model.language)}
          </External>
        )}
        <button
          className="right"
          onClick={() => window.print()}
          title={tr("Tulosta hanketiedot")}
        >
          <Printer />
        </button>
      </div>
    </>
  );
}
function Person({ id, model }) {
  const tr = (value) => t(value, model.language);
  const { all, details, byPerson, open } = model;
  const [name, role, title] = people[id],
    [bio, ...milestones] = histories[id];
  const [segment, set] = useState("Hankkeet"),
    [q, search] = useState("");
  const related = all.filter((p) => p.links[id]);
  const colleagues = Object.keys(people).filter(
    (k) => k !== id && related.some((p) => p.links[k]),
  );
  const filtered = related.filter((p) =>
    (p.name + " " + p.location + " " + p.links[id])
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="win-scroll person-body">
        <div className="profile">
          <div>
            <Portrait id={id} />
            <Credit id={id} />
          </div>
          <div>
            <h1>{name}</h1>
            <div className="job">{tr(role)}</div>
            <p>{tr(bio)}</p>
            <button className="control primary" onClick={() => byPerson(id)}>
              <MapPin /> {tr("Näytä hankkeet kartalla")} ({related.length})
            </button>
          </div>
        </div>
        <div className="tabstrip">
          {["Hankkeet", "Urapolku", "Yhteiset hankkeet"].map((s) => (
            <button key={s} aria-pressed={s === segment} onClick={() => set(s)}>
              {tr(s)}
            </button>
          ))}
        </div>
        {segment === "Hankkeet" && (
          <>
            {related.length > 3 && (
              <label className="search">
                <Search />
                <input
                  placeholder={tr("Rajaa henkilön hankkeita")}
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
            )}
            {!filtered.length && <p>{tr("Ei hakutuloksia.")}</p>}
            {filtered.map((p) => (
              <button className="assoc" key={p.id} onClick={() => details(p)}>
                <img className="thumb" src={image(p.photo)} alt="" />
                <span>
                  <b>{p.name}</b>
                  <small>{p.links[id]}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
          </>
        )}
        {segment === "Urapolku" && (
          <ol className="timeline">
            {milestones.map(([year, event]) => (
              <li key={year}>
                <b>{year}</b>
                <span>{tr(event)}</span>
              </li>
            ))}
          </ol>
        )}
        {segment === "Yhteiset hankkeet" && (
          <>
            <p>
              {tr(
                "Samat hankkeet voivat yhdistää henkilöitä eri vuosilta ja eri tehtävistä.",
              )}
            </p>
            {!colleagues.length && (
              <p>
                {tr("Muita henkilöitä ei ole kirjattu näihin hankkeisiin.")}
              </p>
            )}
            {colleagues.map((k) => (
              <div key={k} className="connection">
                <button onClick={() => open({ type: "person", id: k })}>
                  <Portrait id={k} />
                  {people[k][0]}
                </button>
                <div>
                  {related
                    .filter((p) => p.links[k])
                    .map((p) => (
                      <button key={p.id} onClick={() => details(p)}>
                        {p.name}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
      <div className="win-foot">
        {title.startsWith("https:") ? (
          <External href={title}>{tr("Lähde")} · The Economic Times</External>
        ) : (
          <External href={wiki(title)}>
            {tr("Henkilöhistoria Wikipediassa")}
          </External>
        )}
        <small>{tr("Tehtävät hankkeiden ajalta")}</small>
      </div>
    </>
  );
}

function Agency({ id, model }) {
  const related = model.all.filter((p) => p.agency === id);
  const logo = logoForAgency(id);
  const tr = (value) => t(value, model.language);
  return (
    <div className="win-scroll agency-body">
      <div className="profile agency-profile">
        <div
          data-logo={logo}
          className={"agency-symbol" + (logo ? " has-logo" : "")}
        >
          {logo ? (
            <img
              src={globalThis.bharatLogos?.[logo] || "./logos/" + logo + ".png"}
              alt={id}
            />
          ) : (
            <b>{initialsForAgency(id)}</b>
          )}
        </div>
        <div>
          <h1>{id}</h1>
          <div className="job">
            {tr("Hanketietojen ilmoitettu toteuttaja tai omistaja")}
          </div>
          <p>
            {tr(
              "Hankekohtainen merkintä perustuu koosteessa ilmoitettuun toteuttajaan. Rooli ja vastuut voivat vaihdella hankkeen vaiheittain.",
            )}
          </p>
          {logo && logoCredits[logo] && (
            <a
              className="logo-credit"
              href={logoCredits[logo].source}
              target="_blank"
              rel="noreferrer"
            >
              {tr("Logon lähde")} · {logoCredits[logo].author} ·{" "}
              {logoCredits[logo].license}
            </a>
          )}
          <button
            className="control primary"
            onClick={() => model.showGroup(related, id)}
          >
            <MapPin />
            {tr("Näytä hankkeet kartalla")} ({related.length})
          </button>
        </div>
      </div>
      <h3 className="agency-heading">{tr("Yhteydessä olevat hankkeet")}</h3>
      {!related.length && <p>{tr("Hankkeita ei ole kirjattu.")}</p>}
      {related.map((p) => (
        <button className="assoc" key={p.id} onClick={() => model.details(p)}>
          <img className="thumb" src={image(p.photo)} alt="" />
          <span>
            <b>{p.name}</b>
            <small>
              {p.location} · {tr(categories[p.category])}
            </small>
          </span>
          <ChevronRight />
        </button>
      ))}
    </div>
  );
}
function Comparison({ model }) {
  const tr = (value) => t(value, model.language);
  const {
    compare,
    all,
    addToComparison,
    details,
    close,
    exportCsv,
    showGroup,
  } = model;
  const items = compare.map((id) => all.find((p) => p.id === id));
  const [selection, set] = useState("");
  return (
    <>
      <div className="win-scroll comparison-body">
        <div className="chooser">
          <label>
            {tr("Lisää hanke")}
            <select
              value={selection}
              onChange={(e) => {
                if (e.target.value !== "")
                  addToComparison(Number(e.target.value));
                set("");
              }}
              disabled={items.length >= 3}
            >
              <option value="">{tr("Valitse luettelosta")}</option>
              {all
                .filter((p) => !compare.includes(p.id))
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
          <span>{items.length} / 3</span>
        </div>
        {items.length ? (
          <table>
            <thead>
              <tr>
                <th>{tr("Hanke")}</th>
                {items.map((p) => (
                  <th key={p.id}>
                    <button
                      className="remove"
                      title={tr("Poista vertailusta")}
                      onClick={() => addToComparison(p.id)}
                    >
                      <X />
                    </button>
                    <button className="compare-item" onClick={() => details(p)}>
                      <img src={image(p.photo)} alt="" />
                      {p.name}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["Tila", (p) => <Phase p={p} language={model.language} />],
                ["Alue", (p) => p.location],
                ["Tyyppi", (p) => tr(categories[p.category])],
                ["Laajuus", (p) => p.metric],
                [
                  "Tekniset tiedot",
                  (p) =>
                    specifications(p).map(([field, value]) => (
                      <div key={field}>
                        <small>{tr(field)}</small>
                        <div>{tr(value)}</div>
                      </div>
                    )),
                ],
                ["Kustannusarvio", (p) => p.cost || tr("Ei tiedossa")],
                ["Toteuttaja", (p) => p.agency],
                [
                  "Avainhenkilöt",
                  (p) =>
                    Object.keys(p.links)
                      .map((id) => people[id][0])
                      .join(", ") || tr("Ei tiedossa"),
                ],
                ["Kuvaus", (p) => p.summary],
              ].map(([key, get]) => (
                <tr key={key}>
                  <th>{tr(key)}</th>
                  {items.map((p) => (
                    <td key={p.id}>{get(p)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>
            {tr(
              "Valitse enintään kolme hanketta luettelosta tai hanketietojen Vertaa-painikkeella.",
            )}
          </p>
        )}
        <small>
          {tr(
            "Kustannusarviot voivat kattaa eri vaiheita ja eri vuosien hintoja.",
          )}
        </small>
      </div>
      <div className="win-foot">
        <button disabled={!items.length} onClick={() => showGroup(items)}>
          <MapPin />
          {tr("Näytä kartalla")}
        </button>
        <button disabled={!items.length} onClick={() => exportCsv(items)}>
          {tr("Vie CSV")}
        </button>
        <button className="right control" onClick={close}>
          {tr("Sulje")}
        </button>
      </div>
    </>
  );
}
function Feed({ model: { feed, all, details, language } }) {
  const tr = (value) => t(value, language);
  return (
    <div className="win-scroll info-body">
      <div className="sync">
        <div>
          <b>
            {feed.state === "offline"
              ? tr("Verkkohaku epäonnistui")
              : feed.state === "loading"
                ? tr("Haetaan lähteitä…")
                : feed.count +
                  " / " +
                  all.length +
                  " " +
                  tr("artikkelia haettu")}
          </b>
          <small>
            {feed.checked
              ? tr("Edellinen haku") + " " + format(feed.checked, language)
              : tr("Hankekooste") + " " + reviewed}
          </small>
        </div>
        <button
          className="control"
          onClick={feed.sync}
          disabled={feed.state === "loading"}
        >
          <RefreshCw />
          {tr("Päivitä")}
        </button>
      </div>
      <p>
        {tr(
          "Wikipedia tarkistetaan viiden minuutin välein. Artikkelin muokkaus voi koskea myös muuta kuin hankkeen etenemistä. Tunnistettuja tilakenttiä",
        )}{" "}
        {Object.values(feed.items).filter((e) => e.phase !== undefined).length}.
      </p>
      {all
        .filter((p) => feed.items[p.id])
        .sort((a, b) =>
          feed.items[b.id].timestamp.localeCompare(feed.items[a.id].timestamp),
        )
        .map((p) => {
          const e = feed.items[p.id];
          return (
            <div className="change" key={p.id}>
              <button onClick={() => details(p)}>
                <b>{p.name}</b>
                <small>
                  {format(e.timestamp, language)}{" "}
                  {e.phase !== undefined && " · " + tr(phases[e.phase])}
                </small>
              </button>
              <External href={diff(e)}>{tr("Muutos")}</External>
            </div>
          );
        })}
    </div>
  );
}
function Help({ language }) {
  const tr = (value) => t(value, language);
  return (
    <div className="win-scroll info-body">
      <h2>Bharat Tracker</h2>
      <p>
        {tr(
          "Intian infrastruktuurihankkeita ja historiallisia vertailukohteita. Mukana on valtion, osavaltioiden ja yritysten investointeja.",
        )}
      </p>
      <h3>{tr("Käyttö")}</h3>
      <p>
        {tr(
          "Valitse hanke kartalta tai luettelosta. Voit siirtää ikkunaa otsikkopalkista ja suurentaa sen kaksoisnapsauttamalla. Henkilön nimeä painamalla avaat urapolun ja hankeyhteydet.",
        )}
      </p>
      <dl>
        {[
          ["Ctrl + K", "Hae"],
          ["1 / 2 / 3 / 4", "Kartta / hanketaulukko / henkilöt / yhtiöt"],
          ["Home", "Näytä koko Intia"],
          ["+ / −", "Muuta mittakaavaa"],
          ["M", "Mittaa linnuntietä pisteiden välillä"],
          ["V", "Avaa vertailu"],
          ["Esc", "Sulje ylin ikkuna tai lopeta mittaus"],
        ].map(([key, val]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{tr(val)}</dd>
          </div>
        ))}
      </dl>
      <h3>{tr("Aineisto")}</h3>
      <p>
        {tr("Hankekooste")} {reviewed}.{" "}
        {tr(
          "Tarkemmat lähteet löytyvät hankkeiden ja henkilöiden ikkunoista. Kustannukset ovat eri vuosien arvioita Intian rupioina. Rajatuissa hankkeissa tila koskee mainittua vaihetta. Wikipedia-haussa tunnistettu tilakenttä korvaa koosteessa olevan tilan vain erikseen valituissa kohteissa.",
        )}
      </p>
      <p>
        {tr(
          "Reittiviivat, maantiet ja karttapisteet ovat suuntaa antavia. Läheiset merkit väistävät toisiaan kartalla. Sijaintikartta näyttää hankkeen oman viitepisteen. Luonnonmaantieteellinen kartta noudattaa Natural Earthin rajauksia. Valokuvat on pienennetty Wikimedia Commonsista.",
        )}
      </p>
      <External href="https://www.naturalearthdata.com/">
        Natural Earth
      </External>
      <External href="https://www.openstreetmap.org/copyright">
        © OpenStreetMap contributors
      </External>
      <External href="https://leafletjs.com/">Leaflet</External>
    </div>
  );
}
export function Window({ panel, model, back }) {
  const { type, id } = panel;
  const p = model.all.find((item) => item.id === id);
  return (
    <WindowFrame
      type={type}
      back={back}
      name={
        type === "person" ? people[id][0] : type === "agency" ? id : p?.name
      }
      close={model.close}
      language={model.language}
    >
      {type === "project" && <Project p={p} model={model} />}
      {type === "person" && <Person id={id} model={model} />}
      {type === "agency" && <Agency id={id} model={model} />}
      {type === "gallery" && (
        <Gallery
          language={model.language}
          p={p}
          index={panel.index}
          open={model.open}
        />
      )}
      {type === "comparison" && <Comparison model={model} />}
      {type === "feed" && <Feed model={model} />}
      {type === "help" && <Help language={model.language} />}
    </WindowFrame>
  );
}
