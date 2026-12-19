import { useState, useEffect, useRef } from 'react'
import { projects } from './projects'

const storageKey = 'bharat:wikipedia:v1'
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* session only */
  }
}

// Only interpret an explicit infobox field for single-scope projects.
// In particular an operational reactor or an open section isn't a finished project.
const statuses = new Map([
  ['under construction', 0],
  ['partially operational', 1],
  ['operational', 2],
  ['active', 2],
  ['commissioned', 2],
  ['opened', 2],
  ['open', 2],
  ['completed', 2],
])
async function refresh(last) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    redirects: '1',
    origin: '*',
    titles: projects.map((p) => p.title).join('|'),
    prop: 'revisions',
    rvslots: 'main',
    rvprop: 'ids|timestamp|content',
    rvsection: '0',
  })
  const response = await fetch('https://en.wikipedia.org/w/api.php?' + params, {
    headers: {
      'Api-User-Agent':
        'BharatProjectsTracker/1.0 (https://github.com/KSPKtechStudios/BharatProjectsTracker)',
    },
    signal: AbortSignal.timeout(20000),
    cache: 'no-store',
  })
  if (!response.ok) throw Error()
  const { query } = await response.json()
  const aliases = new Map(
    [...(query.normalized || []), ...(query.redirects || [])].map((r) => [r.from, r.to]),
  )
  const items = { ...last.items }
  let count = 0
  for (const p of projects) {
    const name = aliases.get(p.title) || p.title
    const rev = query.pages.find((page) => page.title === (aliases.get(name) || name))?.revisions?.[0]
    if (!rev?.timestamp || !rev.revid) continue
    const raw = rev.slots?.main?.content || ''
    const status = raw
      .match(/^\s*\|\s*status\s*=\s*([^|<\n]+)/im)?.[1]
      ?.trim()
      .toLowerCase()
    const normalized = [4, 8].includes(p.id)
      ? { o: 'operational', uc: 'under construction' }[status] || status
      : status
    const phase = [0, 4, 6, 8, 15, 17, 22].includes(p.id) ? statuses.get(normalized) : undefined
    items[p.id] = { timestamp: rev.timestamp, revision: rev.revid, phase }
    count++
  }
  if (!count) throw Error()
  return { items, checked: Date.now(), count }
}
export function useFeed() {
  const [data, setData] = useState(() => read(storageKey, { items: {} }))
  const [state, setState] = useState('loading')
  const busy = useRef(false)
  async function sync() {
    if (busy.current) return
    busy.current = true
    setState('loading')
    try {
      const next = await refresh(read(storageKey, { items: {} }))
      save(storageKey, next)
      setData(next)
      setState('ready')
    } catch {
      setState('offline')
    } finally {
      busy.current = false
    }
  }
  useEffect(() => {
    sync()
    const tick = setInterval(() => {
      if (!document.hidden) sync()
    }, 300000)
    const wake = () => {
      if (!document.hidden && Date.now() - (read(storageKey, {}).checked || 0) > 300000) sync()
    }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', sync)
    return () => {
      clearInterval(tick)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', sync)
    }
  }, [])
  return { ...data, state, sync }
}
