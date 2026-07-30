import type { JSX } from "react";

import type { TileState } from "../model/scoring";

import "./keyboard.scss";

/** The two non-letter keys, named to match `KeyboardEvent.key`. */
export const ENTER_KEY = "Enter";
export const BACKSPACE_KEY = "Backspace";

/**
 * @property letterStates - Best-known state per letter, used to tint the keys.
 * @property onKey - Receives a single lowercase letter, {@link ENTER_KEY} or
 *                   {@link BACKSPACE_KEY}. Deliberately the same shape as a
 *                   physical `KeyboardEvent.key`, so both input paths converge
 *                   on one handler.
 */
interface KeyboardProps {
  letterStates: ReadonlyMap<string, TileState>;
  onKey: (key: string) => void;
}

/** A key that is not a plain letter. */
interface SpecialKey {
  key: string;
  /** Painted on the key. */
  label: string;
  /** Announced instead of {@link label}, which may be a bare symbol. */
  ariaLabel: string;
}

const ENTER: SpecialKey = { key: ENTER_KEY, label: "Enter", ariaLabel: "Enter, submit guess" };
const BACKSPACE: SpecialKey = { key: BACKSPACE_KEY, label: "⌫", ariaLabel: "Backspace, delete letter" };

/**
 * Standard QWERTY, with Enter and Backspace flanking the bottom row.
 *
 * Without these two keys the game is unplayable on a touch device, which has no
 * physical keyboard to fall back on.
 */
const ROWS: ReadonlyArray<ReadonlyArray<string | SpecialKey>> = [
  [..."qwertyuiop"],
  [..."asdfghjkl"],
  [ENTER, ..."zxcvbnm", BACKSPACE],
];

/** Score names for the screen-reader label on each key. */
const STATE_LABELS: Record<TileState, string> = {
  correct: "correct",
  present: "in the word",
  absent: "not in the word",
};

/**
 * The on-screen keyboard.
 *
 * Keys are real `<button>` elements so they are reachable by Tab, operable with
 * Enter and Space, and announced with their current hint.
 */
export function Keyboard({ letterStates, onKey }: KeyboardProps): JSX.Element {
  return (
    <div className="keyboard" data-onscreen-keyboard>
      {ROWS.map((row, rowIndex) => (
        <div className="keyboard__row" key={rowIndex}>
          {row.map((entry) => {
            const special = typeof entry !== "string";
            const key = special ? entry.key : entry;
            const state = special ? undefined : letterStates.get(key);

            const label = special
              ? entry.ariaLabel
              : state
                ? `${key}, ${STATE_LABELS[state]}`
                : key;

            return (
              <button
                type="button"
                key={key}
                className={`key${special ? " key--wide" : ""}`}
                data-state={state}
                aria-label={label}
                onClick={() => onKey(key)}
              >
                {special ? entry.label : key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
