# Nemesis: Retaliation Table Companion

A table companion for Nemesis: Retaliation, including offline play.

## Live app

https://junni01.github.io/nemesis-retaliation-companion/

Every push to `main` runs the tests and publishes `dist/` to GitHub Pages.

## Run locally

The app is static and requires no build step. From the repository root, start a local HTTP server:

```bash
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. Offline support uses a service worker; production deployment should use HTTPS.

## Project structure

- `dist/`: app, assets, offline service worker and manifest.
- `data/`: reference data and source/audit files.
- `scripts/`: data and offline-version maintenance scripts.
- `tests/`: component-flow and offline tests.

## Tests

Run from the repository root with Node.js:

```bash
node tests/component-flows.cjs
node tests/offline.cjs
```

## Source import

Imported from ChatGPT Sites version 58 (source commit `b9691a881334c1a2cd2941927030afee7defcd6c`). All original tracked source files were preserved. The original ChatGPT Site is separate and is not updated from this repository.
