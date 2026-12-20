"""Run after networks.py with its intermediate OSM subset."""
import osmium as osm, shapely as geo
import sys,json,re,collections
from pathlib import Path
patterns={
1:'delhi mumbai expressway|delhi vadodara expressway|mumbai vadodara expressway',
5:'chenab bridge katra banihal rail link',7:'atal tunnel',10:'ganga expressway',12:'delhi meerut rrts',13:'bogibeel bridge',15:'east west corridor aqua line',
22:'samruddhi mahamarg.*|mumbai nagpur expressway',23:'western dedicated freight corridor',
34:'(bangalore|bengaluru) chennai expressway( ne 7)?|chennai to bangalore expressway( ne 7)?',
35:'mumbai trans harbour link|atal setu',122:'delhi meerut expressway',
200:'bundelkhand expressway',201:'purvanchal expressway',202:'agra lucknow expressway',203:'yamuna expressway',204:'(delhi )?eastern peripheral expressway',205:'delhi western peripheral expressway|kundli manesar palwal expressway',206:'dwarka expressway',207:'trans haryana expressway',210:'delhi dehradun expressway',211:'gorakhpur link expressway',212:'ahm(a|e)dabad vadodara expressway',213:'bangalore mysore expressway|bengaluru mysuru expressway',215:'mumbai coastal road',216:'rajiv gandhi sea link|bandra worli sea link',217:'mumbai pune expressway( toll road)?',227:'pink line jaipur metro',232:'delhi metro pink line( underground)?',233:'delhi metro magenta line',234:'airport express line',326:'vidyasagar setu'}
matcher=re.compile('|'.join(f'(?P<p{k}>{v})' for k,v in patterns.items()))
lines=collections.defaultdict(list)
factory=osm.geom.WKBFactory()
for w in osm.FileProcessor(sys.argv[1]).with_locations('sparse_mem_array').with_filter(osm.filter.EntityFilter(osm.osm.WAY)):
 t=w.tags
 if t.get('service') or t.get('highway','').endswith('_link'):continue
 name=t.get('name:en') or t.get('name','')
 m=matcher.fullmatch(re.sub('[^a-z0-9]+',' ',name.lower()).strip())
 if not m:continue
 k=int(m.lastgroup[1:])
 line=geo.from_wkb(factory.create_linestring(w))
 x,y=line.coords[0]
 if name=='Atal Setu':
  if 15.4<y<15.6:k=224
  elif not 18.8<y<19.2:continue
 if k==234 and not 28<y<29:continue
 if k==15 and not 22<y<23:continue
 lines[k].append(line)
out={}
for k,parts in sorted(lines.items()):
 shape=geo.line_merge(geo.multilinestrings(parts))
 print(k,round(shape.length*105),flush=True)
 out[k]=[[[round(y,5),round(x,5)] for x,y in l.coords] for l in geo.get_parts(geo.simplify(shape,.000025,preserve_topology=False))]
Path('src/map/project-lines.json').write_text(json.dumps(out,separators=(',',':')))
