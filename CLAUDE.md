# Working on this app

- Edit `src/`, then run `python3 build.py`. It writes `public/index.html`, the page that gets published.
- All of `src/*.js` ends up in one shared `<script>`, so two top-level names that are the same break the page. After building, take the inline script out of `public/index.html` and run `node --check` on it.
- Run the tests in `tests/` before publishing (see README). `tests/mock.js` stands in for the artifact runtime: database, voice, dictation and AI.
  - Tests can call top-level functions from `page.evaluate`, but can't reach top-level `const`s. Keep the helpers they use, such as `speechText`, as function declarations.
- The live app is the Claude artifact `580c21f3-978f-4761-a17b-ea68315bff67`, private to its owner.
  - Publish with `publish_files` in patch mode: `index.html`, plus only the data files that changed. The artifact already holds the tiles and JSON files.
  - Keep its declared capabilities: assets, db, dictation, downloads, sample images, tts, user profile.
- The farm's records are in the artifact's database, not in this repository. Back up the documents before any bulk change.
  - `settings/main`: farm settings, such as `planted` for the 2023 palms.
  - `palms/<id>`: edits to single palms.
  - `events`: the work log.
  - `products`: supplements and medicines.
  - `data/users/<uid>/yaqob`: Yaqob's memory.
- Yaqob's spoken text (`speak`) may carry light Arabic vowel marks so the voice reads Jordanian words correctly. Text on screen goes through `stripTk`, which removes the marks except the shadda.
- Never put the owner's name, email or other personal details in the app, the repository or commit messages.
