# Nemesis: Retaliation Table Companion

A table companion for Nemesis: Retaliation, including offline play.

## Live app

https://junni01.github.io/nemesis-retaliation-companion/

Every push to `main` builds the app, runs the tests and publishes `dist/` to GitHub Pages.

## Run locally

Needs Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

`npm run dev` reloads as you edit, without offline support. To try the published version, offline included, run `npm run build` and then `npm run preview`.

## Project structure

- `index.html`: page frame, menu and dialogs.
- `src/data/`: cards, tokens and reference text (JSON).
- `src/game/`: rules, decks, the Intruder bag, saves and their types.
- `src/ui/`: screens, diagrams and screen effects.
- `src/styles/`: styles, in the order they apply.
- `src/ui/stage.ts`, `src/ui/effects.ts`: the suspense build-up before each result, and its timing.
- `src/actions.ts`: what each button does.
- `src/service-worker.ts`, `src/offline.ts`: offline play and updates.
- `public/`: icons, manifest and data credits, copied as they are.
- `data/`, `scripts/`: source card data, and `python scripts/update-card-data.py` to import it into `src/data/`.
- `dist/`: build output, not in Git. The app is one HTML file, so a downloaded copy works by itself.

## Tests

The tests run the built app, so build first. The build also checks the types.

```bash
npm run build
npm test
```

## Source import

Imported from ChatGPT Sites version 58 (source commit `b9691a881334c1a2cd2941927030afee7defcd6c`). All original tracked source files were preserved. The original ChatGPT Site is separate and is not updated from this repository.
