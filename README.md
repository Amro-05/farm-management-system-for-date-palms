# Farm management system for date palms

A one-page web app for two Medjool date-palm farms in Al Karameh, Jordan Valley, with about 1,229 palms.
It runs as a Claude artifact and uses the artifact's database, voice, dictation and AI.
Opened anywhere else, it runs as a preview where nothing is saved.

## What it does

- **Farm map:** a satellite map of both farms with every palm on it, by farm, block, row and position.
  Tap a palm to see or edit whether it's male or female, its health, stage, planting date and age, its notes, and everything given to it.
  You can colour the map by health, age, male or female, last fertiliser or yield.
- **Work log:** record supplements and fertiliser, harvests, health problems and other work.
  You can record it for one palm, a row, a block, or palms you select on the map.
- **Supplements & medicines:** the products used on the farm, with their usual doses.
- **Reports:** yield per season, palm health, ages and everything given to the palms, with CSV downloads.
- **Care guide:** what the palms need this month for each age group, and the pests and diseases to watch.
- **Yaqob (يعقوب):** an assistant with a man's voice who talks in a light Egyptian dialect.
  You can ask him anything, log work by voice, or send him a photo of a palm to check.
  He can be opened from the iPhone Home Screen or with "Hey Siri".
- Arabic and English.

## Folders

| Path | What it is |
| --- | --- |
| `src/` | The app's source. `app.js`: map, palms, work log, reports. `yaqob.js`: the assistant's talk screen, speech and memory. `yaqob_svg.js`: his drawing. `ai.js`: AI helpers. `i18n.js`: Arabic and English text. Also `app.css`, `body.html` and `leaflet.clean.css` |
| `public/` | What the page loads. `palms.json`: each palm's ID, block, row and coordinates. `farms.json`: farm outlines, grid and labels. `tile_ranges.json`: which satellite tiles to load. `yaqob-icon.png`: the Home Screen icon |
| `build.py` | Joins `src/` into one page, `public/index.html` |
| `tools/fetch_tiles.py` | Downloads the satellite tiles into `public/tiles/` |
| `tools/make-icon.js` | Redraws `public/yaqob-icon.png` from Yaqob's drawing |
| `tools/palm-mapping/` | The scripts that found each palm in the satellite photo (see its README) |
| `tests/` | Browser tests. `tests/mock.js` stands in for Claude's artifact features |

The built page and the satellite tiles are not stored in the repository; the commands below make them.

## Build and run

```bash
python3 tools/fetch_tiles.py
```

```bash
python3 build.py
```

```bash
python3 -m http.server 8000 --directory public
```

Then open http://localhost:8000. Without Claude it opens in preview mode, where nothing is saved.

## Tests

The tests need Node.js and Playwright with Chromium. Build first; each test starts its own server on port 8765.

```bash
node tests/run8.js
```

Each test prints what it checked and ends with `ERRORS: []` when the page had no errors. Screenshots go to `tests/out/`.

| Test | Checks |
| --- | --- |
| `run8.js` | Desktop with Claude's voice and dictation: talk screen, captions, memory, Home Screen guide |
| `run9.js` | iPhone without Claude's voice: Arabic, keyboard microphone, the phone's voice, logging work by voice |
| `run10.js` | Sound button, reload, Stop while thinking, photo check |
| `run11.js` | When speech starts, Stop, captions, the iPhone voice tip, interrupting Yaqob |
| `run12.js` | The planting date of the 2023 palms |
| `speech_unit.js` | How Yaqob says numbers, units, times and palm IDs aloud |
| `faces.js` | Draws Yaqob at each size into `tests/out/faces.png` |

## Data

The farm's records (work log, palm edits, products, Yaqob's memory) live in the artifact's database, not in this repository.

## Credits

- Map: [Leaflet](https://leafletjs.com) 1.9.4, BSD-2-Clause, © Volodymyr Agafonkin and CloudMade. Its stylesheet, with the image links removed, is `src/leaflet.clean.css`.
- Satellite photo: Esri World Imagery, © Esri and Vantor. The tiles are downloaded from Esri, not stored here, and are used under Esri's terms.
- Font: IBM Plex Sans Arabic (SIL Open Font License), from Google Fonts.
