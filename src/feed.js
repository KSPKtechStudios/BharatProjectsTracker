import { useMemo, useState, useEffect, useRef } from "react";
import { projects } from "./projects";
import seed from "./revisionSeed.json";
import baseline from "./candidates.json";
import { sources, queryUrl, normalizePages, projectKey } from "./discovery";

const storageKey = "bharat:wikipedia:v1";
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* session only */
  }
}

// Only interpret an explicit infobox field for single-scope projects.
// In particular an operational reactor or an open section isn't a finished project.
const statuses = new Map([
  ["under construction", 0],
  ["partially operational", 1],
  ["operational", 2],
  ["active", 2],
  ["commissioned", 2],
  ["opened", 2],
  ["open", 2],
  ["completed", 2],
]);
async function requestBatch(batch) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    redirects: "1",
    origin: "*",
    titles: batch.map((p) => p.title).join("|"),
    prop: "revisions",
    rvslots: "main",
    rvprop: "ids|timestamp|content",
    rvsection: "0",
  });
  const response = await fetch("https://en.wikipedia.org/w/api.php?" + params, {
    headers: {
      "Api-User-Agent":
        "BharatProjectsTracker/1.0 (https://github.com/KSPKtechStudios/BharatProjectsTracker)",
    },
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
  if (!response.ok) throw Error();
  const { query } = await response.json();
  const aliases = new Map(
    [...(query.normalized || []), ...(query.redirects || [])].map((r) => [
      r.from,
      r.to,
    ]),
  );
  const items = {};
  let count = 0;
  for (const p of batch) {
    const name = aliases.get(p.title) || p.title;
    const page = query.pages.find(
      (page) => page.title === (aliases.get(name) || name),
    );
    const rev = page?.revisions?.[0];
    if (!Date.parse(rev?.timestamp) || !Number.isSafeInteger(rev?.revid))
      continue;
    const raw = rev.slots?.main?.content || "";
    const status = raw
      .match(/^\s*\|\s*status\s*=\s*([^|<\n]+)/im)?.[1]
      ?.trim()
      .toLowerCase();
    const normalized = [4, 8].includes(p.id)
      ? { o: "operational", uc: "under construction" }[status] || status
      : status;
    const phase = [
      0, 4, 6, 8, 15, 17, 22, 113, 124, 126, 128, 137, 142,
    ].includes(p.id)
      ? statuses.get(normalized)
      : undefined;
    items[p.id] = {
      timestamp: rev.timestamp,
      revision: rev.revid,
      pageid: page.pageid,
      checked: Date.now(),
      phase,
    };
    count++;
  }
  if (!count) throw Error();
  return items;
}

const discoveryKey = "bharat:discovery:v1";
const period = 300000;
const known = new Set(projects.map((p) => projectKey(p.title)));
async function loadCategory(index) {
  const res = await fetch(queryUrl(index), {
    signal: AbortSignal.timeout(16000),
    cache: "no-store",
    credentials: "omit",
  });
  if (!res.ok) throw Error();
  return normalizePages(await res.json(), index);
}
export async function inspectRevisions(title, signal) {
  const params = new URLSearchParams({
    action: "query",
    prop: "revisions",
    titles: title,
    redirects: 1,
    rvlimit: 12,
    rvprop: "ids|timestamp|size",
    format: "json",
    formatversion: 2,
    origin: "*",
  });
  const res = await fetch("https://en.wikipedia.org/w/api.php?" + params, {
    signal,
    credentials: "omit",
  });
  if (!res.ok) throw Error();
  const rows = (await res.json()).query?.pages?.[0]?.revisions?.filter(
    (r) => Number.isSafeInteger(r.revid) && Date.parse(r.timestamp),
  );
  if (!rows?.length) throw Error();
  return rows;
}
function merge(last, fresh, checked) {
  const changes = [];
  for (const [id, current] of Object.entries(fresh)) {
    const prev = last.items[id];
    if (last.checked && prev && current.revision !== prev.revision) {
      changes.push({ id: Number(id), ...current, previous: prev.phase });
    }
  }
  return {
    items: { ...last.items, ...fresh },
    checked,
    count: Object.keys(fresh).length,
    changes: [...changes, ...(last.changes || [])].slice(0, 500),
  };
}
export function useFeed() {
  const [data, setData] = useState(() => {
    const stored = read(storageKey, { items: {} });
    return { ...stored, items: { ...seed, ...stored.items } };
  });
  const [leads, setLeads] = useState(() =>
    read(discoveryKey, { groups: baseline, seen: {} }),
  );
  const [state, setState] = useState("loading");
  const [leadState, setLeadState] = useState("loading");
  const [readAt, setReadAt] = useState(() => read("monitorSeen", 0));
  const [pinned, setPinned] = useState(() => read("monitorPins", []));
  const busy = useRef(false),
    scanning = useRef(false);
  const scanAt = useRef(0),
    checkedAt = useRef(0);
  const last = useRef(data),
    cache = useRef(leads);
  async function scan() {
    if (scanning.current) return;
    scanning.current = true;
    scanAt.current = Date.now();
    setLeadState("loading");
    try {
      const groups = { ...cache.current.groups },
        seen = { ...cache.current.seen };
      let count = 0;
      const times = { ...cache.current.times };
      const keys = Object.keys(sources);
      for (let i = 0; i < keys.length; i += 2) {
        await Promise.allSettled(
          keys.slice(i, i + 2).map(async (key) => {
            const list = await loadCategory(key);
            const ids = new Set(groups[key].map((p) => p.pageid));
            for (const p of list)
              if (!ids.has(p.pageid)) seen[p.pageid] = Date.now();
            times[key] = Date.now();
            groups[key] = list;
            count++;
          }),
        );
      }
      if (!count) throw Error();
      cache.current = { groups, seen, count, times, checked: Date.now() };
      setLeads(cache.current);
      save(discoveryKey, cache.current);
      setLeadState(count === keys.length ? "ready" : "partial");
    } catch {
      setLeadState("offline");
    } finally {
      scanning.current = false;
    }
  }
  async function refresh() {
    if (busy.current) return;
    busy.current = true;
    checkedAt.current = Date.now();
    setState("loading");
    try {
      const fresh = {};
      for (let n = 0; n < projects.length; n += 60) {
        const result = await Promise.allSettled(
          [projects.slice(n, n + 30), projects.slice(n + 30, n + 60)]
            .filter((a) => a.length)
            .map(requestBatch),
        );
        for (const r of result)
          if (r.status === "fulfilled") Object.assign(fresh, r.value);
      }
      if (!Object.keys(fresh).length) throw Error();
      last.current = merge(last.current, fresh, Date.now());
      save(storageKey, last.current);
      setData(last.current);
      setState("ready");
    } catch {
      setState("offline");
    } finally {
      busy.current = false;
    }
  }
  function sync() {
    refresh();
    scan();
  }
  useEffect(() => {
    function wake() {
      if (document.hidden) return;
      if (Date.now() - checkedAt.current >= period) refresh();
      if (Date.now() - scanAt.current >= 3 * period) scan();
    }
    sync();
    const timer = setInterval(wake, 30000);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", sync);
    };
  }, []);
  const candidates = useMemo(() => {
    const registered = new Set(Object.values(data.items).map((p) => p.pageid));
    return Array.from(
      new Map(
        [...pinned, ...Object.values(leads.groups).flat()].map((p) => [
          p.pageid,
          p,
        ]),
      ).values(),
    )
      .filter(
        (p) => !known.has(projectKey(p.title)) && !registered.has(p.pageid),
      )
      .map((p) => ({
        ...p,
        firstSeen: leads.seen[p.pageid],
        pinned: pinned.some((x) => x.pageid === p.pageid),
      }));
  }, [leads, pinned, data.items]);
  function pin(p) {
    const next = p.pinned
      ? pinned.filter((x) => x.pageid !== p.pageid)
      : [...pinned, p];
    save("monitorPins", next);
    setPinned(next);
  }
  function acknowledge() {
    const now = Date.now();
    save("monitorSeen", now);
    setReadAt(now);
  }
  return {
    ...data,
    changes: data.changes || [],
    state,
    sync,
    readAt,
    acknowledge,
    candidates,
    pin,
    leadState,
    leadChecked: leads.checked,
    leadCheckedByCategory: leads.times,
    sourceCount: leads.count || 0,
  };
}
