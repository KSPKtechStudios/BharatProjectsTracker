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
  LocateFixed,
  Layers,
  Maximize,
  Minimize,
  Check,
  ArrowUpRight,
  Info,
} from 'lucide-react'
import countries from './map/world.json'
import states from './map/states.json'
import rivers from './map/water.json'
import lakes from './map/lakes.json'
import relief from './map/relief.webp'
import { categories, colors, wiki } from './projects'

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
export const icons = [TrainFront, Road, Bridge, Zap, Plane, Anchor]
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
    color: '#a7aea2',
    weight: 1,
    fillColor: f.properties.india ? '#fcf9ef' : '#e9ede3',
    fillOpacity: 1,
  }))
  geo(lakes, { fillColor: '#add7e7', fillOpacity: 1, stroke: false })
  geo(rivers, { color: '#94cce3', weight: 0.9, opacity: 0.77 })
  geo(states, { color: '#b8b4a7', weight: 1, dashArray: '4 3', opacity: 0.88 })
  geo(
    countries.filter((c) => c.properties.india),
    { fill: false, color: '#8b9183', weight: 1.45 },
  )
  const pane = map.createPane('hillshade')
  pane.style.zIndex = 410
  pane.style.pointerEvents = 'none'
  pane.style.mixBlendMode = 'multiply'
  L.imageOverlay(
    relief,
    [
      [-9, 26],
      [54, 141],
    ],
    { pane: 'hillshade', opacity: 0.61, className: 'relief' },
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
  return { local, streets }
}
function home(map) {
  map.invalidateSize()
  const size = map.getSize()
  const zoom = Math.log2(Math.min((size.y - 100) / 0.088, (size.x - 72) / 0.087) / 256)
  map.setView([21.3, 81.85], Math.max(3, zoom), { animate: false })
}

function separate(map, projects) {
  const used = []
  return projects.map((p) => {
    const point = map.latLngToLayerPoint(p.point)
    let loc = point
    for (let n = 0; n < 120 && used.some((u) => u.distanceTo(loc) < 39); n++) {
      const angle = n * 2.4
      loc = point.add([Math.cos(angle) * Math.sqrt(n + 1) * 9, Math.sin(angle) * Math.sqrt(n + 1) * 9])
    }
    used.push(loc)
    return [p, map.layerPointToLatLng(loc), point.distanceTo(loc) > 5]
  })
}

export default function IndiaMap({
  items,
  filter,
  setFilter,
  highlight,
  onDetails,
  focus,
  full,
  setFull,
}) {
  const ref = useRef(null),
    mapRef = useRef(null),
    base = useRef(null),
    marks = useRef({})
  const [layers, setLayers] = useState(false),
    [streets, setStreets] = useState(false),
    [routes, setRoutes] = useState(true)
  const [failure, setFailure] = useState(false)
  const [zoom, setZoom] = useState(0)
  useEffect(() => {
    const map = L.map(ref.current, {
      zoomControl: false,
      zoomSnap: 0.05,
      zoomDelta: 0.75,
      minZoom: 3,
      maxZoom: 18,
      maxBounds: [
        [-9, 26],
        [54, 141],
      ],
      maxBoundsViscosity: 1,
      attributionControl: false,
    })
    mapRef.current = map
    home(map)
    base.current = basemap(map)
    L.control.attribution({ prefix: false }).addTo(map)
    L.control.scale({ imperial: false, maxWidth: 86 }).addTo(map)
    const update = () => setZoom(map.getZoom())
    map.on('zoomend', update).on('click', () => setLayers(false))
    update()
    const fail = () => {
      setStreets(false)
      setFailure(true)
      if (map.getZoom() > 8) map.setZoom(8)
    }
    base.current.streets.on('tileerror', fail)
    // Keep the selected project centered, including on the observer's initial callback.
    const observer = new ResizeObserver(() => map.invalidateSize({ animate: false }))
    observer.observe(ref.current)
    return () => {
      observer.disconnect()
      map.remove()
    }
  }, [])
  const streetMode = streets || (!failure && zoom > 8)
  useEffect(() => {
    const { local, streets: osm } = base.current
    const map = mapRef.current
    map.removeLayer(streetMode ? local : osm)
    map.addLayer(streetMode ? osm : local)
    map.setMaxZoom(failure ? 8 : 18)
  }, [streetMode, failure])
  useEffect(() => {
    const map = mapRef.current
    const group = L.layerGroup().addTo(map)
    marks.current = {}
    function draw() {
      group.clearLayers()
      for (const [p, position, offset] of separate(map, items)) {
        const color = colors[p.category],
          Icon = icons[p.category]
        if (routes && p.route && map.getZoom() < 8) {
          L.polyline(p.route, { interactive: false, color: '#fff', weight: 5, opacity: 0.9 }).addTo(
            group,
          )
          L.polyline(p.route, { interactive: false, color, weight: 3, dashArray: '6 5' }).addTo(group)
        }
        if (offset)
          L.polyline([p.point, position], { interactive: false, color, weight: 1.4 }).addTo(group)
        const marker = L.marker(position, {
          keyboard: false,
          icon: L.divIcon({
            className: 'project-pin',
            iconSize: [36, 36],
            html: renderToStaticMarkup(
              <a
                href={p.official || wiki(p.title)}
                target="_blank"
                rel="noreferrer"
                aria-label={p.name + ' – avaa lähde'}
                style={{ background: color }}
              >
                <Icon />
              </a>,
            ),
          }),
        }).addTo(group)
        marks.current[p.id] = marker
        const tip = document.createElement('div')
        tip.innerHTML = renderToStaticMarkup(
          <>
            <b>
              {p.name} <ArrowUpRight size={14} />
            </b>
            <button>
              <Info size={14} /> Hanketiedot
            </button>
          </>,
        )
        tip.querySelector('button').onclick = (e) => {
          e.stopPropagation()
          onDetails(p)
        }
        marker.bindTooltip(tip, { direction: 'top', offset: [0, -13], interactive: true, opacity: 1 })
        marker.getElement().oncontextmenu = (e) => {
          e.preventDefault()
          onDetails(p)
        }
      }
    }
    draw()
    map.on('zoomend', draw)
    return () => {
      map.off('zoomend', draw)
      group.remove()
    }
  }, [items, routes, onDetails])
  useEffect(() => {
    const m = marks.current[highlight]
    if (!m) return
    m.setZIndexOffset(5000).openTooltip()
    return () => {
      m.closeTooltip()
      m.setZIndexOffset(0)
    }
  }, [highlight, items])
  useEffect(() => {
    if (!focus) return
    const map = mapRef.current
    map.setView(focus.point, Math.max(6.6, map.getZoom()), { animate: false })
    marks.current[focus.id]?.openTooltip()
  }, [focus])
  return (
    <section className="map" aria-label="Intian hankekartta">
      <div ref={ref} className="canvas" />
      <div className="tools">
        <button title={full ? 'Palauta sivupalkki' : 'Suurenna kartta'} onClick={() => setFull(!full)}>
          {full ? <Minimize /> : <Maximize />}
        </button>
        <button title="Karttatasot" aria-expanded={layers} onClick={() => setLayers(!layers)}>
          <Layers />
        </button>
        <div>
          <button title="Lähennä" onClick={() => mapRef.current.zoomIn()}>
            <Plus />
          </button>
          <button title="Loitonna" onClick={() => mapRef.current.zoomOut()}>
            <Minus />
          </button>
        </div>
        <button title="Näytä koko Intia" onClick={() => home(mapRef.current)}>
          <LocateFixed />
        </button>
      </div>
      {layers && (
        <div className="layers float">
          <strong>Karttatasot</strong>
          {['Maasto', 'Katukartta'].map((name, i) => (
            <button
              key={i}
              onClick={() => {
                setFailure(false)
                setStreets(!!i)
                if (!i && zoom > 8) mapRef.current.setZoom(8)
              }}
            >
              {name}
              {+streetMode === i && <Check size={16} />}
            </button>
          ))}
          <label>
            <input type="checkbox" checked={routes} onChange={() => setRoutes(!routes)} /> Ohjeelliset
            reitit
          </label>
        </div>
      )}
      {failure && (
        <button className="notice float" onClick={() => setFailure(false)}>
          Katukartta ei latautunut. Yritä uudelleen.
        </button>
      )}
      <div className="legend float">
        {categories.map((name, i) => {
          const Icon = icons[i]
          return (
            <button key={i} aria-pressed={filter === i} onClick={() => setFilter(filter === i ? -1 : i)}>
              <i style={{ background: colors[i] }}>
                <Icon />
              </i>
              {name}
            </button>
          )
        })}
      </div>
      {!streetMode && <span className="attribution">© Natural Earth · Leaflet</span>}
    </section>
  )
}
