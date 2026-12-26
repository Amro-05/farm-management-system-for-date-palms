"""Downloads the satellite map tiles the app shows, into public/tiles/{z}/{x}/{y}.jpg.

The tiles are Esri World Imagery, so they are not stored in this repository.
public/tile_ranges.json lists the tile columns and rows for each zoom level (13 to 18).
Tiles already on disk are skipped.

    python3 tools/fetch_tiles.py            # into public/
    python3 tools/fetch_tiles.py some/dir   # into some/dir/tiles (reads some/dir/tile_ranges.json)
"""
import json, pathlib, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

PUB = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent / 'public'
URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'


def get(job):
    z, x, y = job
    dst = PUB / 'tiles' / str(z) / str(x) / f'{y}.jpg'
    if dst.exists():
        return 0
    dst.parent.mkdir(parents=True, exist_ok=True)
    data = urllib.request.urlopen(URL.format(z=z, x=x, y=y), timeout=60).read()
    part = dst.with_suffix('.part')
    part.write_bytes(data)
    part.replace(dst)
    return 1


ranges = json.loads((PUB / 'tile_ranges.json').read_text())
jobs = [(int(z), x, y) for z, (x0, x1, y0, y1) in ranges.items()
        for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]
with ThreadPoolExecutor(8) as ex:
    new = sum(ex.map(get, jobs))
print(f'{len(jobs)} tiles, {new} downloaded, {len(jobs) - new} already there')
