"""Rebuild RBI time series from layout-preserving PDF text (pdftotext -layout).
Pass a directory containing 139.txt, 140.txt and 141.txt. Source URLs in regions.json.
"""
from pathlib import Path
import json
import re
import sys

folder = Path(sys.argv[1])
tables = {}
for number in [139, 140, 141]:
    source = (folder / f'{number}.txt').read_text()
    rows = {}
    years = []
    for line in source.splitlines():
        if line.strip().startswith('State/'):
            years = [int(x) for x in re.findall(r'20[0-9]{2}', line)]
            rows = {}
            continue
        if not years or not line.strip() or 'India.' in line:
            continue
        if 'ALL INDIA' in rows:
            continue
        cols = line.strip().split()
        values = cols[-len(years):]
        if len(cols)<=len(years) or not all(re.fullmatch('[-0-9,.]+',v) for v in values):
            continue
        name = ' '.join(cols[:-len(years)]).replace('&','and').replace(' Islands','')
        rows['ALL INDIA' if name=='Total' else name] = [int(v.replace(',','')) if v not in ('-','.') else None for v in values]
    if number==139:
        a,b = rows.pop('Dadra and Nagar Haveli'),rows.pop('Daman and Diu')
        rows['Dadra and Nagar Haveli and Daman and Diu']=[x+y for x,y in zip(a,b)]
        rows.pop('Others')
    else:
        rows['Jammu and Kashmir + Ladakh']=rows.pop('Jammu and Kashmir')
    if not years or years[-1]!=2025 or 'ALL INDIA' not in rows:
        raise ValueError(f'Cannot read table {number}')
    tables[number]=dict(years=years,rows=rows)
Path('src/map/history.json').write_text(json.dumps(tables,ensure_ascii=False,indent=2)+'\n')
