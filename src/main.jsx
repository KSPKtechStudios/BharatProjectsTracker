import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Map as MapIcon,
  MapPin,
  Search,
  Bookmark,
  Users,
  X,
  ChevronDown,
  ChevronRight,
  ArrowUpRight,
  List,
  Info,
  SlidersHorizontal,
  RefreshCw,
  LocateFixed,
  Radio,
  WifiOff,
  ArrowLeft,
  ArrowUpDown,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import IndiaMap, { icons } from './Map'
import { people, projects, categories, phases, colors, reviewed, wiki } from './projects'
import credits from './credits.json'
import { useFeed, read, save } from './feed'
import './style.css'

const tabs = ['Kartta', 'Hankkeet', 'Henkilöt', 'Tallennetut']
const tabIcons = [MapIcon, List, Users, Bookmark]
const image = (id) => './photos/' + id + '.jpg'
const format = (time) =>
  new Date(time).toLocaleString('fi-FI', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
const source = (p) => p.official || wiki(p.title)
const historyUrl = (entry) => 'https://en.wikipedia.org/w/index.php?diff=' + entry.revision
function External({ href, children, className, title }) {
  return (
    <a className={className} href={href} target="_blank" rel="noreferrer" title={title}>
      {children}
      <ArrowUpRight size={15} />
    </a>
  )
}
function Clock() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="clock" title="Intian paikallisaika">
      <span className="flag">☸</span>
      {now.toLocaleTimeString('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
      })}{' '}
      IST
    </div>
  )
}
function Portrait({ id }) {
  return credits[id] ? (
    <img className="avatar" alt="" src={image(id)} />
  ) : (
    <span className="avatar">
      {people[id][0]
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')}
    </span>
  )
}
function Save({ active, onClick }) {
  return (
    <button
      className={'save' + (active ? ' active' : '')}
      title={active ? 'Poista tallennus' : 'Tallenna hanke'}
      aria-pressed={active}
      onClick={onClick}
    >
      <Bookmark size={18} fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
function Phase({ p }) {
  return <span className={'phase phase' + p.phase}>{phases[p.phase]}</span>
}
function Credit({ id }) {
  const [name, license, url, link] = credits[id]
  return (
    <small className="credit">
      <a href={url} target="_blank" rel="noreferrer">
        {name || 'Wikimedia Commons'}
      </a>{' '}
      ·{' '}
      {link ? (
        <a href={link.replace('http:', 'https:')} target="_blank" rel="noreferrer">
          {license}
        </a>
      ) : (
        license
      )}
    </small>
  )
}
function Dialog({ close, children }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialogBody">
        <button className="close" title="Sulje" onClick={close}>
          <X size={20} />
        </button>
        {children}
      </div>
    </dialog>
  )
}
function Select({ value, set, options, label, icon }) {
  return (
    <label className="select">
      {icon}
      <span>{options[value] || label}</span>
      <ChevronDown size={15} />
      <select aria-label={label} value={value} onChange={(e) => set(+e.target.value)}>
        <option value={-1}>{label}</option>
        {options.map((name, i) => (
          <option key={i} value={i}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}
function App() {
  const feed = useFeed()
  const [tab, setTab] = useState(0),
    [search, setSearch] = useState(''),
    [type, setType] = useState(-1),
    [status, setStatus] = useState(-1)
  const [saved, setSaved] = useState(() => read('bookmarks', []))
  const [panel, setPanel] = useState(null),
    [highlight, setHighlight] = useState(null)
  const [focus, setFocus] = useState(null),
    [full, setFull] = useState(false),
    [sorted, setSorted] = useState(false)
  const [mobileList, setMobileList] = useState(false)
  const list = useRef(null)
  const details = useCallback((p) => setPanel({ project: p.id }), [])
  function toggle(id) {
    const arr = saved.includes(id) ? saved.filter((k) => k !== id) : [...saved, id]
    setSaved(arr)
    save('bookmarks', arr)
  }
  function clear() {
    setSearch('')
    setType(-1)
    setStatus(-1)
  }
  function go(i) {
    setTab(i)
    setFull(false)
    setMobileList(false)
    setHighlight(null)
    setFocus(null)
    clear()
    setPanel(null)
  }
  function locate(p) {
    go(0)
    setFocus({ ...p })
  }
  const all = useMemo(
    () => projects.map((p) => ({ ...p, phase: feed.items[p.id]?.phase ?? p.phase })),
    [feed.items],
  )
  const matches = (str) => str.toLowerCase().includes(search.trim().toLowerCase())
  const items = useMemo(() => {
    const filtered = all.filter(
      (p) =>
        (tab !== 3 || saved.includes(p.id)) &&
        (type === -1 || type === p.category) &&
        (status === -1 || status === p.phase) &&
        matches(
          [
            p.name,
            p.location,
            p.title,
            p.agency,
            categories[p.category],
            p.summary,
            ...Object.keys(p.links).map((i) => people[i][0]),
          ].join(' '),
        ),
    )
    return sorted ? filtered.sort((a, b) => a.name.localeCompare(b.name, 'fi')) : filtered
  }, [tab, type, status, search, all, saved, sorted])
  useEffect(() => {
    list.current?.scrollTo(0, 0)
    setHighlight(null)
  }, [type, status, search, tab, sorted])
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape' && !panel) {
        setMobileList(false)
        setFull(false)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [panel])
  const person = panel?.person,
    selected = all.find((p) => p.id === panel?.project)
  const entry = selected && feed.items[selected.id]
  const personProjects = (id) => all.filter((p) => p.links[id])
  const persons = Object.keys(people).filter((id) =>
    matches(
      people[id].join(' ') +
        ' ' +
        personProjects(id)
          .map((p) => p.name)
          .join(' '),
    ),
  )
  const map = tab === 0
  const filterBox = (
    <div className="filterBox">
      <div className="sectionTitle">
        <h1>{tab === 3 ? 'Tallennetut' : tab === 2 ? 'Henkilöt' : 'Suurhankkeet'}</h1>
        <span className="count">{tab === 2 ? persons.length : items.length}</span>
        {tab !== 2 && (
          <button
            title={sorted ? 'Alkuperäinen järjestys' : 'Aakkosjärjestys'}
            className={'sort' + (sorted ? ' active' : '')}
            aria-pressed={sorted}
            onClick={() => setSorted(!sorted)}
          >
            <ArrowUpDown size={17} />
          </button>
        )}
        {map && (
          <button className="mobile" onClick={() => setMobileList(false)}>
            <X />
          </button>
        )}
      </div>
      <div className="filters">
        <label className="search">
          <Search size={18} />
          <input
            placeholder={tab === 2 ? 'Hae henkilöä tai hanketta…' : 'Hae hanketta tai sijaintia…'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button title="Tyhjennä" onClick={() => setSearch('')}>
              <X size={16} />
            </button>
          )}
        </label>
        {tab !== 2 && (
          <div className="picks">
            <Select
              options={categories}
              label="Kaikki tyypit"
              value={type}
              set={setType}
              icon={<SlidersHorizontal size={15} />}
            />
            <Select options={phases} label="Kaikki tilat" value={status} set={setStatus} />
          </div>
        )}
      </div>
    </div>
  )
  const empty = (
    <div className="empty">
      <Search />
      <b>{tab === 3 && !saved.length ? 'Ei tallennettuja hankkeita' : 'Ei hakutuloksia'}</b>
      {tab === 3 && !saved.length ? (
        <button onClick={() => go(0)}>Selaa karttaa</button>
      ) : (
        <button onClick={clear}>Tyhjennä suodattimet</button>
      )}
    </div>
  )

  return (
    <>
      <header>
        <button className="brand" onClick={() => go(0)}>
          <img src="./bharat.svg" alt="" />
          Bharat<span>Tracker</span>
        </button>
        <nav>
          {tabs.map((name, i) => {
            const Icon = tabIcons[i]
            return (
              <button key={i} className={tab === i ? 'current' : ''} onClick={() => go(i)}>
                <Icon size={18} />
                {name}
              </button>
            )
          })}
        </nav>
        <div className="utilities">
          <button className="updates" title="Lähdepäivitykset" onClick={() => setPanel({ feed: true })}>
            <i className={feed.state} />
            Päivitykset
          </button>
          <Clock />
          <button title="Tietoa ja lähteet" onClick={() => setPanel({ info: true })}>
            <Info size={19} />
          </button>
        </div>
      </header>
      <main className={map ? 'workspace' : 'page'}>
        {tab === 2 ? (
          <section className="directory">
            {filterBox}
            <p>Henkilön tehtävä on ilmoitettu hankkeeseen osallistumisen ajalta.</p>
            <div className="grid">
              {persons.map((id) => (
                <button key={id} className="personCard" onClick={() => setPanel({ person: id })}>
                  <Portrait id={id} />
                  <div>
                    <h3>{people[id][0]}</h3>
                    <span>{people[id][1]}</span>
                    <b>
                      {personProjects(id).length}{' '}
                      {personProjects(id).length === 1 ? 'hanke' : 'hanketta'}
                    </b>
                  </div>
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
            {!persons.length && empty}
          </section>
        ) : (
          !full && (
            <section className={map ? 'side' + (mobileList ? ' shown' : '') : 'directory'}>
              {filterBox}
              <div className={map ? 'list' : 'grid'} ref={list}>
                {items.map((p) => {
                  const Icon = icons[p.category]
                  return (
                    <article
                      className={map ? 'row' : 'card'}
                      key={p.id}
                      onClick={(e) => {
                        if (!e.target.closest('button,a')) details(p)
                      }}
                      onMouseEnter={() => setHighlight(p.id)}
                      onMouseLeave={() => setHighlight(null)}
                    >
                      <a
                        className="photo"
                        href={source(p)}
                        target="_blank"
                        rel="noreferrer"
                        title={p.name + ' – avaa lähde'}
                      >
                        <img alt="" src={image(p.photo)} />
                      </a>
                      <div className="text">
                        {!map && (
                          <div className="category" style={{ color: colors[p.category] }}>
                            <Icon />
                            {categories[p.category]}
                          </div>
                        )}
                        <External
                          className="projectName"
                          href={source(p)}
                          title={p.official ? 'Avaa virallinen sivu' : 'Avaa Wikipedia'}
                        >
                          {p.name}
                        </External>
                        <span className="location">
                          <MapPin size={13} />
                          {p.location}
                        </span>
                        <Phase p={p} />
                      </div>
                      <div className="actions">
                        <Save active={saved.includes(p.id)} onClick={() => toggle(p.id)} />
                        <button
                          className="more"
                          title={'Hanketiedot ja henkilöt – ' + p.name}
                          onClick={() => details(p)}
                        >
                          {map ? (
                            <Info size={17} />
                          ) : (
                            <>
                              Hanketiedot <ChevronRight size={16} />
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  )
                })}
                {!items.length && empty}
              </div>
            </section>
          )
        )}
        {map && (
          <>
            <IndiaMap
              items={items}
              filter={type}
              setFilter={setType}
              highlight={highlight}
              onDetails={details}
              focus={focus}
              full={full}
              setFull={setFull}
            />
            <button
              className="mobile showList float"
              onClick={() => {
                setFull(false)
                setMobileList(true)
              }}
            >
              <List size={17} /> Hankkeet ({items.length})
            </button>
          </>
        )}
      </main>
      {panel && (
        <Dialog close={() => setPanel(null)} key={JSON.stringify(panel)}>
          {selected && (
            <>
              <img
                className="hero"
                src={image(selected.photo)}
                alt={selected.caption || selected.name}
              />
              <div className="body">
                <div className="between">
                  <Phase p={selected} />
                  <Save active={saved.includes(selected.id)} onClick={() => toggle(selected.id)} />
                </div>
                <h2>{selected.name}</h2>
                <span className="location">
                  <MapPin size={15} />
                  {selected.location}
                </span>
                <p>{selected.summary}</p>
                <div className="facts">
                  {[
                    ['Laajuus', selected.metric],
                    ['Toteuttaja / omistaja', selected.agency],
                    ['Kustannusarvio', selected.cost],
                  ].map(
                    ([key, v]) =>
                      v && (
                        <div key={key}>
                          <small>{key}</small>
                          <strong>{v}</strong>
                        </div>
                      ),
                  )}
                </div>
                <div className="buttons">
                  <button onClick={() => locate(selected)}>
                    <LocateFixed size={17} /> Näytä kartalla
                  </button>
                  {selected.official && <External href={selected.official}>Virallinen sivu</External>}
                  <External href={wiki(selected.title)}>Wikipedia</External>
                </div>
                <h3>Hankkeeseen osallistuneet</h3>
                {!Object.keys(selected.links).length && (
                  <p>Henkilöiden rooleja ei ole vielä vahvistettu.</p>
                )}
                {Object.entries(selected.links).map(([id, role]) => (
                  <button
                    className="assoc"
                    key={id}
                    onClick={() => setPanel({ person: id, back: selected.id })}
                  >
                    <Portrait id={id} />
                    <div>
                      <b>{people[id][0]}</b>
                      <span>{role}</span>
                    </div>
                    <ChevronRight size={18} />
                  </button>
                ))}
                <footer>
                  Hanketiedot {reviewed} ·{' '}
                  {entry?.phase !== undefined
                    ? 'Tila Wikipedian tietolaatikosta'
                    : 'Tila hankekoosteesta'}
                  {entry && (
                    <External href={historyUrl(entry)}>
                      Artikkelia muokattu {format(entry.timestamp)}
                    </External>
                  )}
                  {selected.caption && <div>{selected.caption}</div>}
                  <Credit id={selected.photo} />
                </footer>
              </div>
            </>
          )}
          {person && (
            <div className="body">
              {panel.back !== undefined && (
                <button className="back" onClick={() => setPanel({ project: panel.back })}>
                  <ArrowLeft size={16} /> Takaisin hankkeeseen
                </button>
              )}
              <div className="profile">
                <Portrait id={person} />
                <h2>{people[person][0]}</h2>
                <p>{people[person][1]} hankkeen aikana</p>
                <External href={wiki(people[person][2])}>Henkilö Wikipediassa</External>
              </div>
              <h3>Hankkeet ja roolit</h3>
              {personProjects(person).map((p) => (
                <div key={p.id} className="role">
                  <button className="assoc" onClick={() => details(p)}>
                    <img src={image(p.photo)} alt="" />
                    <div>
                      <b>{p.name}</b>
                      <span>{p.links[person]}</span>
                    </div>
                    <ChevronRight size={18} />
                  </button>
                  <External href={wiki(p.title)}>Hankkeen lähde</External>
                </div>
              ))}
              {credits[person] && (
                <footer>
                  Henkilökuva · <Credit id={person} />
                </footer>
              )}
            </div>
          )}
          {panel.feed && (
            <div className="body">
              <h2>Lähdepäivitykset</h2>
              <p>
                Wikipedian artikkelimuutokset uusimmasta alkaen. Muokkaus voi koskea myös muuta kuin
                hankkeen etenemistä.
              </p>
              <div className="sync">
                {feed.state === 'offline' ? <WifiOff /> : <Radio />}
                <div>
                  {feed.state === 'offline'
                    ? 'Verkkohaku epäonnistui'
                    : feed.state === 'loading'
                      ? 'Haetaan lähteitä…'
                      : feed.count + ' artikkelia haettu'}
                  <small>
                    {feed.checked
                      ? 'Viimeisin haku ' + format(feed.checked)
                      : 'Paikallinen kooste ' + reviewed}
                  </small>
                </div>
                <button onClick={feed.sync} disabled={feed.state === 'loading'} title="Päivitä nyt">
                  <RefreshCw size={18} />
                </button>
              </div>
              <p>
                Haku viiden minuutin välein ikkunan ollessa näkyvissä. Sovellus seuraa seitsemän hankkeen
                tilakenttää. Viime haussa tunnistettuja tiloja on{' '}
                {Object.values(feed.items).filter((item) => item.phase !== undefined).length}.
              </p>
              {[...all]
                .filter((p) => feed.items[p.id])
                .sort((a, b) => feed.items[b.id].timestamp.localeCompare(feed.items[a.id].timestamp))
                .map((p) => {
                  const item = feed.items[p.id]
                  return (
                    <div className="change" key={p.id}>
                      <button onClick={() => details(p)}>
                        <b>{p.name}</b>
                        <small>
                          {format(item.timestamp)}{' '}
                          {item.phase !== undefined ? ' · ' + phases[item.phase] : ''}
                        </small>
                      </button>
                      <External href={historyUrl(item)}>Muutos</External>
                    </div>
                  )
                })}
            </div>
          )}
          {panel.info && (
            <div className="body">
              <h2>Bharat Tracker</h2>
              <p>
                Valikoima Intian suurhankkeita, joita on edistetty tai avattu BJP:n johtamien hallitusten
                aikana vuodesta 2014 alkaen. Osa hankkeista käynnistyi aiemmin. Mukana on osavaltioiden
                ja yksityisten toimijoiden hankkeita.
              </p>
              <h3>Näin tutkit karttaa</h3>
              <p>
                Karttamerkki, kuva ja hankkeen nimi avaavat virallisen sivun tai Wikipedian. Listan ⓘ
                näyttää laajuuden, lähteet ja henkilöiden roolit. Karttamerkin oikea painike avaa samat
                tiedot.
              </p>
              <p>
                Katkoviivat kuvaavat reittejä suuntaa antavasti. Vierekkäisiä merkkejä siirretään
                erilleen. Lähennä tarkentaaksesi sijaintia. Katunäkymä tarvitsee verkkoyhteyden.
              </p>
              <h3>Tiedot ja lähteet</h3>
              <p>
                Kooste {reviewed}. Kustannukset ovat eri vuosien arvioita Intian rupioina. Tila koskee
                kuvauksessa mainittua vaihetta. Wikipedian päivitykset eivät ole viranomaisvahvistuksia.
              </p>
              <button className="back" onClick={() => setPanel({ feed: true })}>
                <Radio size={16} /> Lähdepäivitykset
              </button>
              <p>
                Kartta ja maaston varjostus © Natural Earth. Rajat noudattavat aineiston kuvausta. Kuvat
                on pienennetty Wikimedia Commonsista. Kuvaajien ja lisenssien tiedot ovat hanke- ja
                henkilönäkymissä.
              </p>
              <External href="https://www.naturalearthdata.com/">Natural Earth</External>
              <External href="https://www.openstreetmap.org/copyright">
                © OpenStreetMap contributors
              </External>
              <External href="https://leafletjs.com/">Leaflet</External>
            </div>
          )}
        </Dialog>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
