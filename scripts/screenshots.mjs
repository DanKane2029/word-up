#!/usr/bin/env node
/**
 * Captures the README screenshots from the running app.
 *
 * These are real screenshots of the real UI, regenerated rather than hand-made,
 * so they cannot drift into showing something the app does not actually do.
 *
 * Playwright is not a project dependency — it is only needed to refresh these
 * images, which is rare. Install it on demand:
 *
 *   npm i --no-save playwright-core
 *   # and have a chromium available (see BROWSER below)
 *
 * Then, in one terminal:      npm run dev
 * and in another:             node scripts/screenshots.mjs
 *
 * Determinism comes from two things:
 *   - `?answer=` pins the word, so the board is always the same (development
 *     only; the parameter does nothing in a production build).
 *   - `reducedMotion: "reduce"` skips the reveal animation, landing directly on
 *     the settled colours instead of racing the stagger delays.
 */

import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright-core";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000/word-up";
const ANSWER = "lemon";
const OUT_DIR = fileURLToPath(new URL("../docs/screenshots", import.meta.url));

/**
 * Chromium binary. Playwright's own cache is the default; override with
 * CHROMIUM_PATH if yours lives elsewhere.
 */
const BROWSER =
  process.env.CHROMIUM_PATH ??
  `${process.env.HOME}/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome`;

/**
 * `crane` then `melon` against `lemon` is chosen to put all four tile states on
 * the board at once — grey, yellow, green, and unplayed rows — and to tint a
 * useful spread of keys. Adding `lemon` wins the game and raises the dialog.
 */
const SHOTS = [
  { name: "gameplay-dark", colorScheme: "dark", guesses: ["crane", "melon"] },
  { name: "gameplay-light", colorScheme: "light", guesses: ["crane", "melon"] },
  { name: "win-dark", colorScheme: "dark", guesses: ["crane", "melon", ANSWER] },
];

const VIEWPORT = { width: 760, height: 940 };

/**
 * Types a word and submits it, failing if the app rejected the guess.
 *
 * A rejected guess would silently produce a screenshot of the wrong state, so
 * the toast is treated as an error rather than ignored.
 */
async function play(page, word) {
  for (const letter of word) {
    await page.keyboard.press(letter);
  }
  await page.keyboard.press("Enter");

  const toast = page.locator(".toast");
  if (await toast.isVisible().catch(() => false)) {
    throw new Error(`guess "${word}" was rejected: ${await toast.textContent()}`);
  }

  // Let React commit the new row before the next guess.
  await page.waitForTimeout(150);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({ executablePath: BROWSER });

  try {
    for (const shot of SHOTS) {
      const context = await browser.newContext({
        viewport: VIEWPORT,
        colorScheme: shot.colorScheme,
        reducedMotion: "reduce",
        deviceScaleFactor: 2, // Retina-density output, so the images stay crisp.
      });
      const page = await context.newPage();

      await page.goto(`${BASE_URL}/?answer=${ANSWER}`, { waitUntil: "networkidle" });

      // The dev server overlays a Next.js indicator badge. It is tooling chrome,
      // not part of the app, and must not appear in a published screenshot —
      // these images should show what a visitor to the deployed site sees.
      await page.addStyleTag({
        content: "nextjs-portal, [data-nextjs-toast], #__next-build-watcher { display: none !important; }",
      });
      // The answer is drawn on mount, so wait for the board to be interactive.
      await page.waitForSelector(".tile");
      await page.waitForTimeout(200);

      for (const guess of shot.guesses) {
        await play(page, guess);
      }

      if (shot.name.startsWith("win")) {
        await page.waitForSelector('[role="dialog"]');
        await page.waitForTimeout(200);
      }

      const file = `${OUT_DIR}/${shot.name}.png`;
      await page.screenshot({ path: file });
      console.log(`  wrote ${shot.name}.png`);

      await context.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(`\nscreenshots failed: ${error.message}`);
  process.exit(1);
});
