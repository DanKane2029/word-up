#!/usr/bin/env node
/**
 * Regenerates `src/app/data/words.ts` from the canonical public Wordle lists.
 *
 * Word-Up is a static site with no server, so the word data is compiled into
 * the client bundle rather than fetched at runtime. This script is the only
 * thing that ever touches the network: its output is committed, so `npm ci`,
 * `npm test` and `npm run build` all stay offline.
 *
 * Usage: npm run build:words
 *
 * The upstream sources are plain text files maintained by third parties, so
 * nothing here trusts their shape. Everything is filtered to exactly five
 * lowercase letters and then sanity-checked against the expected sizes; any
 * surprise fails the script loudly rather than silently shipping a broken
 * dictionary.
 */

import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const WORD_LENGTH = 5;

/** The ~2.3k curated answers used by the original Wordle, alphabetically. */
const ANSWERS_URL =
  "https://gist.githubusercontent.com/cfreshman/a03ef2cba789d8cf00c08f767e0fad7b/raw/wordle-answers-alphabetical.txt";

/** The ~13k words Wordle accepts as guesses but never uses as answers. */
const GUESSES_URL = "https://raw.githubusercontent.com/tabatkins/wordle-list/main/words";

/** Below these counts the upstream fetch clearly returned something unexpected. */
const MIN_ANSWERS = 2000;
const MIN_GUESSES = 10000;

const OUTPUT_PATH = fileURLToPath(new URL("../src/app/data/words.ts", import.meta.url));

/** Number of words per line in the generated packed string literals. */
const WORDS_PER_LINE = 100;

/**
 * Fetches a URL and returns its body as text, failing loudly on a bad status.
 *
 * @param {string} url
 * @returns {Promise<string>}
 */
async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET ${url} failed: ${response.status} ${response.statusText}`);
  }
  return response.text();
}

/**
 * Extracts the five-letter lowercase words from an arbitrary text blob.
 *
 * Upstream files are newline-delimited today, but splitting on any run of
 * non-letters means a switch to commas or CRLF cannot silently corrupt the
 * result — anything that is not exactly five letters is dropped.
 *
 * @param {string} text
 * @returns {string[]} Sorted, de-duplicated words.
 */
function parseWords(text) {
  const words = text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((word) => word.length === WORD_LENGTH);
  return [...new Set(words)].sort();
}

/**
 * Renders words as a chunked, `join("")`-ed string literal.
 *
 * Packing to a flat string rather than an array of quoted strings roughly
 * halves the bytes shipped to the browser; chunking keeps the generated file
 * reviewable instead of one 75k-character line.
 *
 * @param {string[]} words
 * @returns {string}
 */
function renderPacked(words) {
  const lines = [];
  for (let i = 0; i < words.length; i += WORDS_PER_LINE) {
    lines.push(`  "${words.slice(i, i + WORDS_PER_LINE).join("")}",`);
  }
  return `[\n${lines.join("\n")}\n].join("")`;
}

/**
 * Builds the contents of the generated module.
 *
 * @param {string[]} answers
 * @param {string[]} guesses
 * @returns {string}
 */
function renderModule(answers, guesses) {
  return `/**
 * GENERATED FILE — do not edit by hand.
 * Regenerate with \`npm run build:words\` (see scripts/build-word-lists.mjs).
 *
 * ${answers.length} answers, ${guesses.length} accepted guesses.
 *
 * Both lists are packed as flat strings of ${WORD_LENGTH}-character words and
 * unpacked once at module load, which halves the bytes shipped compared with
 * arrays of quoted strings.
 */

/** Letters per word. The whole game is sized from this one constant. */
export const WORD_LENGTH = ${WORD_LENGTH};

const PACKED_ANSWERS = ${renderPacked(answers)};

const PACKED_GUESSES = ${renderPacked(guesses)};

/**
 * Splits a packed word string back into individual words.
 *
 * @param packed - Concatenated ${WORD_LENGTH}-letter words.
 */
function unpack(packed: string): string[] {
  const words: string[] = [];
  for (let i = 0; i < packed.length; i += WORD_LENGTH) {
    words.push(packed.slice(i, i + WORD_LENGTH));
  }
  return words;
}

/** The pool answers are drawn from: common words that make for a fair game. */
export const ANSWERS: readonly string[] = unpack(PACKED_ANSWERS);

/** Every word accepted as a guess. A superset of {@link ANSWERS}. */
export const VALID_GUESSES: ReadonlySet<string> = new Set(unpack(PACKED_GUESSES));
`;
}

async function main() {
  console.log("Fetching word lists…");
  const [answersText, guessesText] = await Promise.all([
    fetchText(ANSWERS_URL),
    fetchText(GUESSES_URL),
  ]);

  const answers = parseWords(answersText);
  const rawGuesses = parseWords(guessesText);

  if (answers.length < MIN_ANSWERS) {
    throw new Error(
      `Expected at least ${MIN_ANSWERS} answers, parsed ${answers.length} from ${ANSWERS_URL}. ` +
        `The upstream format probably changed.`,
    );
  }
  if (rawGuesses.length < MIN_GUESSES) {
    throw new Error(
      `Expected at least ${MIN_GUESSES} guesses, parsed ${rawGuesses.length} from ${GUESSES_URL}. ` +
        `The upstream format probably changed.`,
    );
  }

  // Every answer must be a legal guess, otherwise a player could be unable to
  // enter the word they are supposed to find.
  const guesses = [...new Set([...rawGuesses, ...answers])].sort();
  const added = guesses.length - rawGuesses.length;

  await writeFile(OUTPUT_PATH, renderModule(answers, guesses), "utf8");

  console.log(`  answers: ${answers.length}`);
  console.log(`  guesses: ${guesses.length}${added > 0 ? ` (${added} added from answers)` : ""}`);
  console.log(`Wrote ${OUTPUT_PATH}`);
}

main().catch((error) => {
  console.error(`\nbuild-word-lists failed: ${error.message}`);
  process.exit(1);
});
