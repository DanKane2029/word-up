# Word-Up

A Wordle clone you can play as many times as you like — no waiting for tomorrow's puzzle.

**▶ [Play it](https://dankane2029.github.io/word-up/)**

| Dark | Light |
|:---:|:---:|
| ![Word-Up in dark mode: the guesses CRANE and MELON scored against the answer, with matching hints on the on-screen keyboard](docs/screenshots/gameplay-dark.png) | ![The same board in light mode](docs/screenshots/gameplay-light.png) |

Six guesses to find a five-letter word. Green means the right letter in the right place,
yellow means it is in the word but somewhere else, and near-black means it is not in the
word at all — on the board and on the keyboard alike.

<p align="center">
  <img
    src="docs/screenshots/win-dark.png"
    alt="The end-of-game dialog reading 'You win! Solved in 3 guesses' over the finished board"
    width="420">
</p>

## Features

- **2,315 curated answers** and a **14,855-word** guess dictionary, so answers are always fair
  words and nearly anything reasonable is accepted as a guess.
- **Correct duplicate-letter scoring** — see [below](#how-duplicate-letters-are-scored).
- **Playable by keyboard, mouse, or touch.** The on-screen keyboard has Enter and Backspace, and
  every key is a real focusable button.
- **Screen-reader support** — tiles and keys announce their state, and a live region reports
  progress and the result.
- **Light and dark themes** following the OS setting, with contrast-checked tile and key colours.
- **Animated reveals** that respect `prefers-reduced-motion`.
- **Fully static.** No server, no API calls, no analytics, no tracking.

## How duplicate letters are scored

This is the part of Wordle that is easy to get wrong. A letter in the answer can only be
"claimed" once, so scoring takes two passes ([`src/app/model/scoring.ts`](src/app/model/scoring.ts)):

1. Mark every exact match, and remove each matched letter from the pool.
2. Only then let the remaining tiles claim what is left over.

A single pass marks a letter yellow even when its only copy in the answer is already green
somewhere else. For example, guessing `EERIE` against the answer `THOSE`:

| | E | E | R | I | E |
|---|---|---|---|---|---|
| One pass | 🟨 | 🟨 | ⬜ | ⬜ | 🟩 |
| Two passes | ⬜ | ⬜ | ⬜ | ⬜ | 🟩 |

`THOSE` has exactly one `E`, and the final tile already has it — so the leading `E`s must be grey.
The suite in [`scoring.test.ts`](src/app/model/scoring.test.ts) pins this and the other duplicate
cases.

## Tech stack

- **Next.js 15** (App Router) with `output: "export"` — every route is prerendered to static HTML
- **React 19** with a single `useReducer` as the game's source of truth
- **TypeScript** in strict mode
- **Sass** with CSS custom properties for theming
- **Vitest** + React Testing Library — 54 tests over scoring, state transitions, the word data, and
  the rendered UI
- **GitHub Actions** → GitHub Pages

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000/word-up
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with Turbopack |
| `npm test` | Run the test suite once |
| `npm run test:watch` | Re-run tests on change |
| `npm run lint` | ESLint |
| `npm run build` | Static export to `out/` |
| `npm run preview` | Serve `out/` at `/word-up`, the way Pages does |
| `npm run build:words` | Regenerate the word lists |
| `npm run screenshots` | Recapture the README screenshots |

Use `npm run preview` rather than a plain static server: the built HTML prefixes every asset with
`/word-up`, so serving `out/` at the domain root produces a page with no CSS or JS — exactly the
failure that would otherwise only show up after deploying.

### Pinning the answer

In development, `?answer=` fixes the word, which is the only practical way to reproduce a specific
case by hand — the answer is deliberately not logged anywhere.

```
http://localhost:3000/word-up/?answer=lemon
```

Then guess `ALLEY`: `LEMON` has a single `L`, so exactly one of the two `L` tiles should light up.
The word must be an accepted guess, otherwise it is ignored with a console warning and a random
answer is used instead. The override re-applies on every new game, so a case can be replayed.

`process.env.NODE_ENV` is inlined at build time, so this branch is eliminated from the production
bundle — the deployed game does not read the parameter and cannot be rigged.

### Screenshots

The images above are captured from the running app rather than made by hand, so they
cannot drift into showing something it does not do. With `npm run dev` in another
terminal:

```bash
npm i --no-save playwright-core   # not a project dependency; only needed to refresh
npm run screenshots               # writes docs/screenshots/
```

`?answer=` pins the word and `prefers-reduced-motion` is forced on, so the board lands
on the same settled state every run instead of racing the reveal animation.

## Word lists

The dictionaries are generated once and committed to
[`src/app/data/words.ts`](src/app/data/words.ts), so builds and tests never touch the network.

```bash
npm run build:words
```

That fetches the canonical public Wordle lists, filters them to five lowercase letters, checks the
result is the size it should be, and guarantees every answer is also an accepted guess. It fails
loudly rather than shipping a half-broken dictionary. Both lists are packed as flat strings and
unpacked at load, which roughly halves the bytes sent to the browser.

## Project structure

```
src/app/
├── layout.tsx            metadata, theme colour, fonts
├── page.tsx              the only route
├── globals.scss          design tokens, light/dark palettes
├── data/words.ts         generated dictionaries
├── model/
│   ├── scoring.ts        scoreGuess + keyboard hint merging
│   └── gameReducer.ts    all state transitions
└── components/
    ├── game.tsx          wires input to the reducer
    ├── guess.tsx         one row of tiles
    └── keyboard.tsx      on-screen keyboard
scripts/
├── build-word-lists.mjs  regenerates the dictionaries
├── preview.mjs           basePath-aware static server
└── screenshots.mjs       recaptures the images above
docs/screenshots/         README images, generated
```

## Deployment

Pushing to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which
lints, tests, builds, and publishes `out/` to Pages. The repo's Pages source must be set to
**GitHub Actions**.

Two things the static export depends on, both easy to lose:

- **`basePath: "/word-up"`** in `next.config.ts`, because the site is served from a repository
  subpath rather than a domain root.
- **`public/.nojekyll`**, because Pages otherwise runs the output through Jekyll, which strips
  every path beginning with an underscore — including Next's `_next/` directory, taking all the CSS
  and JS with it.

The workflow asserts both are present in the build output before deploying.
