"""Builds public/index.html from the files in src/ (one page, all scripts inline)."""
import json, pathlib
R=pathlib.Path(__file__).resolve().parent; S=R/'src'; O=R/'public'
lcss=(S/'leaflet.clean.css').read_text()
tr=json.dumps({int(k):v for k,v in json.load(open(O/'tile_ranges.json')).items()},separators=(',',':'))
js=(S/'i18n.js').read_text()+'\n'+(S/'app.js').read_text().replace('__TR__',tr).replace('/*__AI__*/',(S/'access.js').read_text()+'\n'+(S/'finance.js').read_text()+'\n'+(S/'ai.js').read_text()+'\n'+(S/'yaqob_svg.js').read_text()+'\n'+(S/'yaqob.js').read_text())
html=f'''<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Makhlouf Dates — farm map</title>
<meta name="claude:search" content="A farm management app for date-palm orchards: a satellite map with every palm, a work log, supplements and medicines, reports, a finance ledger and a care guide. People tap a palm to see or edit it, record fertiliser, harvests and treatments, track expenses, income and unpaid bills, and talk to a voice assistant in a farmer's hat. Green and sand colours, in Arabic and English. Also an orchard tracker, farm ledger or plantation dashboard.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap">
<style>{lcss}</style>
<style>{(S/'app.css').read_text()}</style>
</head>
<body>
{(S/'body.html').read_text()}
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<script>
{js}
</script>
</body>
</html>
'''
(O/'index.html').write_text(html)
print('index.html', len(html.encode()), 'bytes')
