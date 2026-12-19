import React, { useEffect, useRef, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  TrainFront,
  Plane,
  Anchor,
  Zap,
  Plus,
  Minus,
  Crosshair,
  LocateFixed,
  Landmark,
  X,
  Ruler,
  Undo2,
  ChevronDown,
  Check,
} from 'lucide-react'
import countries from './map/world.json'
import states from './map/states.json'
import rivers from './map/water.json'
import lakes from './map/lakes.json'
import { image } from './photos'
import relief from './map/relief.webp'
import roads from './map/roads.json'
import { categories, colors, phases } from './projects'

function Road() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.35" strokeLinecap="round">
      <path d="M7.5 3 2 21M16.5 3 22 21M12 3v2m0 4v4m0 4v4" />
    </svg>
  )
}
function Bridge() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 17h22M6 4v16M18 4v16M1 13q4-1 5-7 6 13 12 0 1 6 5 7M10 12v5m4-5v5" />
    </svg>
  )
}
export const icons = [TrainFront, Road, Bridge, Zap, Plane, Anchor, Landmark]
const labels = [
  [22.9, 79.8, 'INTIA', 'nation'],
  [29.5, 67.1, 'PAKISTAN', 'country'],
  [28.4, 83.8, 'NEPAL', 'country'],
  [31.9, 93.1, 'KIINA', 'country'],
  [27.39, 90.55, 'BHUTAN', 'small'],
  [23.75, 90.58, 'BANGLADESH', 'small'],
  [20.7, 96.3, 'MYANMAR', 'country'],
  [7.06, 80.8, 'SRI LANKA', 'small'],
  [16.3, 67.2, 'Arabianmeri', 'sea'],
  [14.9, 87.6, 'Bengalinlahti', 'sea'],
  [28.55, 77.1, 'New Delhi', 'capital west'],
  [19.08, 72.88, 'Mumbai', 'city west'],
  [12.96, 77.58, 'Bengaluru', 'city west'],
  [13.08, 80.27, 'Chennai', 'city east'],
  [17.4, 78.48, 'Hyderabad', 'city east'],
  [22.57, 88.36, 'Kolkata', 'city west'],
  [23.03, 72.57, 'Ahmedabad', 'city west'],
  [26.91, 75.79, 'Jaipur', 'city west'],
  [26.84, 80.95, 'Lucknow', 'city east'],
  [21.15, 79.09, 'Nagpur', 'city east'],
  [25.59, 85.14, 'Patna', 'city east'],
  [26.16, 91.74, 'Guwahati', 'city west'],
  [20.3, 85.83, 'Bhubaneswar', 'city east'],
  [34.09, 74.8, 'Srinagar', 'city west'],
  [30.73, 76.78, 'Chandigarh', 'city east'],
  [23.25, 77.4, 'Bhopal', 'city west', 5.2],
  [15.48, 73.83, 'Panaji', 'city west', 5.1],
  [9.94, 76.26, 'Kochi', 'city west', 5.1],
  [18.52, 73.86, 'Pune', 'city east', 5.2],
  [11.01, 76.95, 'Coimbatore', 'city east', 5.5],
  [21.17, 72.83, 'Surat', 'city west', 5.5],
  [21.25, 81.63, 'Raipur', 'city east', 5.3],
  [23.36, 85.32, 'Ranchi', 'city east', 5.4],
  [26.3, 73.03, 'Jodhpur', 'city west', 5.4],
  [25.31, 82.97, 'Varanasi', 'city east', 5.5],
  [23.7, 90.4, 'Dhaka', 'city east', 5.7],
  [27.72, 85.32, 'Kathmandu', 'city east', 5.6],
  [16.5, 80.65, 'Vijayawada', 'city east', 5.7],
  [17.7, 83.3, 'Visakhapatnam', 'city east', 5.5],
]
function basemap(map) {
  const local = L.layerGroup()
  const geo = (data, style) => L.geoJSON(data, { interactive: false, style }).addTo(local)
  geo(countries, (f) => ({
    color: '#969b90',
    weight: 1,
    fillColor: f.properties.india ? '#fcf9ef' : '#e9ede3',
    fillOpacity: f.properties.india ? 0.04 : 0.38,
  }))
  geo(lakes, { fillColor: '#add7e7', fillOpacity: 1, stroke: false })
  geo(rivers, { color: '#94cce3', weight: 1, opacity: 0.8 })
  const network = geo(roads, { color: '#d3ae7a', weight: 0.78, opacity: 0.56 })
  const borders = geo(states, { color: '#a29c8c', weight: 1.05, dashArray: '4 2', opacity: 0.8 })
  geo(
    countries.filter((c) => c.properties.india),
    { fill: false, color: '#8b9183', weight: 1.45 },
  )
  const pane = map.createPane('hillshade')
  pane.style.zIndex = 340
  pane.style.pointerEvents = 'none'

  L.imageOverlay(
    relief,
    [
      [-9, 26],
      [54, 141],
    ],
    { pane: 'hillshade', opacity: 1, className: 'relief' },
  ).addTo(local)
  const names = L.layerGroup().addTo(local)
  function labelMap() {
    names.clearLayers()
    for (const [lat, lon, name, cls, min = 0] of labels) {
      if (
        map.getZoom() < min ||
        (map.getZoom() > 6.2 && !cls.includes('city') && !cls.includes('capital'))
      )
        continue
      L.marker([lat, lon], {
        interactive: false,
        keyboard: false,
        zIndexOffset: -5000,
        icon: L.divIcon({
          className: 'map-label ' + cls,
          iconSize: [0, 0],
          html: '<span>' + name + '</span>',
        }),
      }).addTo(names)
    }
  }
  labelMap()
  map.on('zoomend', labelMap)
  const streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  })
  return { local, streets, borders, names, network }
}
function home(map) {
  map.invalidateSize()
  const size = map.getSize()
  const zoom = Math.log2(Math.min((size.y - 52) / 0.084, (size.x - 54) / 0.086) / 256)
  map.setView([21.75, 81.85], Math.max(2.7, zoom), { animate: false })
}

function separate(map, projects) {
  const used = []
  return projects.map((p) => {
    const point = map.latLngToLayerPoint(p.point)
    let loc = point
    for (let n = 0; n < 120 && used.some((u) => u.distanceTo(loc) < 30); n++) {
      const angle = n * 2.4
      loc = point.add([Math.cos(angle) * Math.sqrt(n + 1) * 7, Math.sin(angle) * Math.sqrt(n + 1) * 7])
    }
    used.push(loc)
    return [p, map.layerPointToLatLng(loc), point.distanceTo(loc) > 5]
  })
}

export const coords = ([lat, lng]) => lat.toFixed(4) + '° N   ' + lng.toFixed(4) + '° E'
export const km = (meters) =>
  (meters / 1000).toLocaleString('fi-FI', { maximumFractionDigits: 2 }) + ' km'
export const distance = (a, b) => L.latLng(a).distanceTo(b)

function pin(p) {
  const Icon = icons[p.category]
  return L.divIcon({
    className: 'project-pin',
    iconSize: [28, 28],
    html: renderToStaticMarkup(
      <span style={{ background: colors[p.category] }}>
        <Icon />
      </span>,
    ),
  })
}
function line(group, p) {
  L.polyline(p.route, { interactive: false, color: 'white', weight: 5, opacity: 0.9 }).addTo(group)
  L.polyline(p.route, {
    interactive: false,
    color: colors[p.category],
    weight: 2.7,
    dashArray: '7 4',
  }).addTo(group)
}
function init(node, mini = false) {
  const map = L.map(node, {
    zoomControl: false,
    zoomSnap: 0.05,
    zoomDelta: 0.75,
    minZoom: 2.7,
    maxZoom: mini ? 8 : 18,
    preferCanvas: true,
    scrollWheelZoom: !mini,
    maxBounds: [
      [-9, 26],
      [54, 141],
    ],
    maxBoundsViscosity: 1,
    attributionControl: false,
  })
  const ro = new ResizeObserver(() => map.invalidateSize({ animate: false }))
  ro.observe(node)
  map.on('unload', () => ro.disconnect())
  return map
}
export function Locator({ project: p }) {
  const ref = useRef(null)
  useEffect(() => {
    const map = init(ref.current, true)
    map.setView(p.point, 6.15)
    if (p.route) map.fitBounds(p.route, { padding: [22, 22], maxZoom: 7 })
    const base = basemap(map)
    base.local.addTo(map)
    if (p.route) line(map, p)
    L.marker(p.point, { icon: pin(p), interactive: false, keyboard: false }).addTo(map)
    L.control
      .zoom({
        position: 'topright',
        zoomInTitle: 'Lähennä sijaintia',
        zoomOutTitle: 'Loitonna sijaintia',
      })
      .addTo(map)
    L.control.scale({ imperial: false, maxWidth: 70 }).addTo(map)
    return () => map.remove()
  }, [p.id])
  return <div className="locator" aria-label={'Sijainti kartalla – ' + p.name} ref={ref} />
}

export default function IndiaMap({
  items,
  type,
  choose,
  hover,
  details,
  focus,
  active,
  options,
  change,
  measure,
  setMeasure,
  api,
  onCursor,
  reset,
}) {
  const ref = useRef(null),
    mapRef = useRef(null),
    base = useRef(null),
    marks = useRef({})
  const [zoom, setZoom] = useState(0),
    [failure, setFailure] = useState(false),
    [points, setPoints] = useState([])
  const [expand, setExpand] = useState(true)
  const street = options.street || (!failure && zoom > 8)
  useEffect(() => {
    const map = init(ref.current)
    home(map)
    mapRef.current = map
    base.current = basemap(map)
    L.control.attribution({ prefix: false }).addTo(map)
    L.control.scale({ imperial: false, maxWidth: 100, position: 'bottomright' }).addTo(map)
    const update = () => setZoom(map.getZoom())
    map.on('zoomend', update).on('mousemove', (e) => onCursor([e.latlng.lat, e.latlng.lng]))
    update()
    base.current.streets.on('tileerror', () => {
      setFailure(true)
      change('street', false)
      if (map.getZoom() > 8) map.setZoom(8)
    })
    api.current = {
      home: () => home(map),
      zoom: (n) => map.setZoom(map.getZoom() + n),
      fit: (list) => {
        if (list.length)
          map.fitBounds(
            list.flatMap((p) => p.route || [p.point]),
            { padding: [50, 50], maxZoom: 7 },
          )
      },
      base: (v) => {
        if (!v && map.getZoom() > 8) map.setZoom(8)
        setFailure(false)
        change('street', v)
      },
    }
    return () => {
      api.current = null
      map.remove()
    }
  }, [])
  useEffect(() => {
    const b = base.current,
      m = mapRef.current
    for (const name of ['borders', 'network', 'names']) {
      if (options[name]) b.local.addLayer(b[name])
      else b.local.removeLayer(b[name])
    }
    m.removeLayer(street ? b.local : b.streets)
    m.addLayer(street ? b.streets : b.local)
    m.setMaxZoom(failure ? 8 : 18)
  }, [options, street, failure])
  useEffect(() => {
    const map = mapRef.current
    if (!active) return
    map.invalidateSize()
    if (!focus) return
    if (focus.list) {
      api.current.fit(focus.list)
      return
    }
    if (focus.home) {
      home(map)
      return
    }
    if (focus.point) {
      map.setView(focus.point, Math.max(6.6, map.getZoom()), { animate: false })
    }
  }, [active, focus])
  useEffect(() => {
    const m = mapRef.current,
      group = L.layerGroup().addTo(m)
    function draw() {
      group.clearLayers()
      marks.current = {}
      const sorted = focus?.point
        ? [...items].sort((a, b) => Number(b.id === focus.id) - Number(a.id === focus.id))
        : items
      for (const [p, position, offset] of separate(m, sorted)) {
        if (options.routes && p.route && m.getZoom() <= 8) line(group, p)
        if (offset) {
          L.polyline([p.point, position], {
            interactive: false,
            color: colors[p.category],
            weight: 1.45,
          }).addTo(group)
          L.circleMarker(p.point, {
            radius: 2,
            fillOpacity: 1,
            weight: 0,
            color: colors[p.category],
            interactive: false,
          }).addTo(group)
        }
        const marker = L.marker(position, {
          icon: pin(p),
          keyboard: !measure,
          interactive: !measure,
          riseOnHover: true,
        }).addTo(group)
        marks.current[p.id] = marker
        const node = marker.getElement()
        node.setAttribute('aria-label', p.name)
        if (measure) continue
        node.onkeydown = (e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault()
            details(p)
          }
        }
        const html = renderToStaticMarkup(
          <div className="hoverbox">
            <img src={image(p.photo)} alt="" />
            <div>
              <b>{p.name}</b>
              <small>{p.location}</small>
              <small>
                {phases[p.phase]} · {p.metric}
              </small>
            </div>
          </div>,
        )
        marker.bindTooltip(html, { direction: 'auto', offset: [17, 0], opacity: 1 })
        marker.on('click', () => {
          marker.closeTooltip()
          details(p)
        })
        marker.on('contextmenu', (e) => {
          L.DomEvent.preventDefault(e.originalEvent)
          details(p)
        })
        if (p.id === focus?.id) node.classList.add('located')
      }
    }
    draw()
    if (focus?.point && !measure) marks.current[focus.id]?.openTooltip()
    m.on('zoomend', draw)
    return () => {
      m.off('zoomend', draw)
      group.remove()
    }
  }, [items, options.routes, details, measure, focus])
  useEffect(() => {
    const marker = marks.current[hover]
    if (!marker || measure) return
    marker.setZIndexOffset(1000).openTooltip()
    marker.getElement()?.classList.add('located')
    return () => {
      marker.closeTooltip()
      marker.setZIndexOffset(0)
      if (hover !== focus?.id) marker.getElement()?.classList.remove('located')
    }
  }, [items, hover, measure, focus, zoom])
  useEffect(() => {
    const map = mapRef.current
    if (!measure) {
      setPoints([])
      return
    }
    const mark = (e) => setPoints((prev) => [...prev, e.latlng])
    map.on('click', mark)
    map.doubleClickZoom.disable()
    return () => {
      map.off('click', mark)
      map.doubleClickZoom.enable()
    }
  }, [measure])
  useEffect(() => {
    const map = mapRef.current,
      g = L.layerGroup().addTo(map)
    if (points.length) {
      L.polyline(points, { color: '#152939', weight: 2, dashArray: '7 4', interactive: false }).addTo(g)
      points.forEach((v, i) => {
        const dot = L.circleMarker(v, {
          radius: 5,
          weight: 2,
          color: '#142838',
          fillColor: '#fff',
          fillOpacity: 1,
          interactive: false,
        }).addTo(g)
        if (i > 0)
          dot
            .bindTooltip(km(v.distanceTo(points[i - 1])), { permanent: true, direction: 'top' })
            .openTooltip()
      })
    }
    return () => g.remove()
  }, [points])
  const length = points.reduce((d, x, i) => d + (i ? x.distanceTo(points[i - 1]) : 0), 0)
  return (
    <section className={'map' + (measure ? ' measuring' : '')} hidden={!active}>
      <div ref={ref} className="canvas" aria-label="Intian hankekartta" />
      <div className="zoom mapbox">
        <button title="Lähennä (+)" onClick={() => api.current.zoom(0.75)}>
          <Plus />
        </button>
        <button title="Loitonna (−)" onClick={() => api.current.zoom(-0.75)}>
          <Minus />
        </button>
        <button title="Koko Intia (Home)" onClick={() => api.current.home()}>
          <Crosshair />
        </button>
      </div>
      {failure && (
        <button className="mapbox warning" onClick={() => api.current.base(true)}>
          Katukartta ei latautunut · Yritä uudelleen
        </button>
      )}
      {!items.length && (
        <button className="mapbox warning" onClick={reset}>
          Ei hakutuloksia · Tyhjennä rajaukset
        </button>
      )}
      {measure && (
        <div className="measure mapbox">
          <Ruler />
          {points.length < 2 ? (
            points.length ? (
              'Valitse seuraava piste'
            ) : (
              'Valitse alkupiste'
            )
          ) : (
            <b>Yhteensä {km(length)}</b>
          )}
          <button
            disabled={!points.length}
            title="Poista viimeinen piste"
            onClick={() => setPoints(points.slice(0, -1))}
          >
            <Undo2 />
          </button>
          <button onClick={() => setMeasure(false)} title="Lopeta mittaus">
            <X />
          </button>
        </div>
      )}
      {options.legend && (
        <div className="legend mapbox">
          <button className="legend-head" aria-expanded={expand} onClick={() => setExpand(!expand)}>
            Hanketyypit <ChevronDown size={14} />
          </button>
          {expand &&
            categories.map((name, i) => {
              const Icon = icons[i]
              return (
                <button key={i} aria-pressed={type === i} onClick={() => choose(type === i ? -1 : i)}>
                  <i style={{ background: colors[i] }}>
                    <Icon />
                  </i>
                  {name}
                  {type === i && <Check size={14} />}
                </button>
              )
            })}
        </div>
      )}
      {!street && <span className="attribution">Natural Earth · Leaflet</span>}
    </section>
  )
}
