"""Generate Bharat's offline OSM layers with osmium 4.4 and shapely 2.2.

python scripts/networks.py india-261219.osm.pbf /tmp/networks.osm.pbf
Original data © OpenStreetMap contributors, ODbL 1.0.
"""
import gzip
import json
import math
import struct
import sys
import tempfile
from collections import defaultdict
from pathlib import Path

import osmium as osm
import shapely as geo

source, subset = map(Path, sys.argv[1:3])
out = Path("public/networks")
out.mkdir(parents=True, exist_ok=True)
categories = {
    "highway": ["motorway", "trunk", "primary", "motorway_link", "trunk_link", "primary_link"],
    "railway": ["rail", "narrow_gauge", "light_rail", "subway"],
    "power": ["line", "minor_line", "cable"],
}


def extract():
    tags = osm.filter.TagFilter(*[(k, v) for k, values in categories.items() for v in values])
    refs = osm.IdTracker()
    with tempfile.TemporaryDirectory() as temp:
        ways = Path(temp, "selected.osm.pbf")
        with osm.SimpleWriter(ways) as writer:
            for way in osm.FileProcessor(source, osm.osm.WAY).with_filter(tags):
                writer.add_way(way)
                refs.add_references(way)
        print("Selected ways. Collecting coordinates.", flush=True)
        with osm.SimpleWriter(subset) as writer:
            with osm.io.Reader(source, osm.osm.NODE) as nodes:
                osm.apply(nodes, refs.id_filter(), writer)
            osm.apply(ways, writer)


def classify(t):
    name = t.get('name:en') or t.get('name', '')
    ref = t.get('ref', '')
    if t.get('power') in categories['power']:
        volts = t.get('voltage', '').split(';')
        kv = sorted({int(x)/1000 for x in volts if x.strip().isdigit()}, reverse=True)
        rank = 0 if kv and kv[0] >= 220 else 2 if t['power'] != 'line' else 1
        rating = ' / '.join(f'{v:g} kV' for v in kv)
        return 'power', rank, rating, name or ref or t.get('operator', '')
    if t.get('railway') in categories['railway']:
        rank = 2 if t.get('service') else 1 if t['railway'] != 'rail' or t.get('usage') in ('branch','industrial') else 0
        gauge = t.get('gauge', '')
        return 'railway', rank, (gauge + ' mm' if gauge else ''), name or ref or t.get('operator', '')
    rank = 2 if t['highway'].endswith('_link') else int(t['highway'] == 'primary')
    return 'highway', rank, ref, name


def project(lon, lat):
    size = 1 << 26
    return (round((lon + 180) * size / 360),
            round((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * size / 2))


def encode(path, by_label, overview=False):
    # World coordinates at z18, delta-coded as zigzag varints.
    data = bytearray()
    labels = []
    count = 0
    def number(n):
        while n >= 128:
            data.append(128 | (n & 127))
            n >>= 7
        data.append(n)
    for (rank, spec, name, extra), parts in sorted(by_label.items()):
        if overview and rank == 2:
            continue
        index = len(labels)
        labels.append([rank, spec, name, dict(extra)])
        merged = geo.line_merge(geo.multilinestrings(parts)) if len(parts) > 1 else parts[0]
        for line in geo.get_parts(geo.simplify(merged, 0.00065 if overview else 0.000022, preserve_topology=False)):
            pts = [project(x,y) for x,y in line.coords]
            for start in range(0, len(pts)-1, 191):
                chunk = pts[start:start+192]
                number(index)
                number(len(chunk))
                x, y = chunk[0]
                number(x)
                number(y)
                for a,b in chunk[1:]:
                    for d in (a-x, b-y):
                        number((d << 1) ^ (d >> 31))
                    x,y = a,b
                count += len(chunk)
    header = json.dumps(labels, ensure_ascii=False, separators=(',',':')).encode()
    payload = struct.pack('<II', len(header), count) + header + data
    path.write_bytes(gzip.compress(payload, compresslevel=6, mtime=0))
    print(path, count, "vertices;", path.stat().st_size, "bytes", flush=True)


if not subset.exists():
    extract()
groups = {key: defaultdict(list) for key in categories}
counts = {key: 0 for key in categories}
factory = osm.geom.WKBFactory()
fp = osm.FileProcessor(subset).with_locations('sparse_mem_array')
for way in fp.with_filter(osm.filter.EntityFilter(osm.osm.WAY)):
    if way.tags.get('area') == 'yes':
        continue
    try:
        shape = geo.from_wkb(factory.create_linestring(way))
    except (osm.InvalidLocationError, RuntimeError):
        continue
    key, rank, spec, name = classify(way.tags)
    extra = tuple((tag,way.tags[tag]) for tag in (
        'start_date','opening_date','construction:date','operator','from','to','lanes',
        'maxspeed','surface','electrified','frequency','circuits','cables','voltage'
    ) if tag in way.tags and way.tags[tag] != name)
    groups[key][rank, spec, name, extra].append(shape)
    counts[key] += 1
print(counts, flush=True)
for key in categories:
    encode(out / (key + "-overview.bin"), groups[key], overview=True)
    encode(out / (key + ".bin"), groups.pop(key))
