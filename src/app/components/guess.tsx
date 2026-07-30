import type { CSSProperties, JSX } from "react";

import { WORD_LENGTH } from "../data/words";
import type { TileState } from "../model/scoring";

import "./guess.scss";

/**
 * One row of the board.
 *
 * @property letters - The word shown in this row. May be shorter than
 *                     `WORD_LENGTH` while it is being typed, or empty.
 * @property states - Scores for each letter once the row has been submitted, or
 *                    `null` for the row in progress and rows not yet played.
 * @property invalid - Set on the active row when a submission was rejected, to
 *                     play a shake and draw the eye to it.
 */
interface GuessProps {
  letters: string;
  states: readonly TileState[] | null;
  invalid?: boolean;
}

/** Score names for the screen-reader label on each tile. */
const STATE_LABELS: Record<TileState, string> = {
  correct: "correct",
  present: "in the word, wrong position",
  absent: "not in the word",
};

/**
 * Renders a row of letter tiles.
 *
 * The tile count comes from `WORD_LENGTH`, not from the answer's length, so the
 * whole board is laid out on the very first paint — before an answer has been
 * drawn — rather than collapsing to nothing and popping in.
 */
export function Guess({ letters, states, invalid = false }: GuessProps): JSX.Element {
  const submitted = states !== null;

  return (
    <div className={`guess${invalid ? " guess--invalid" : ""}`}>
      {Array.from({ length: WORD_LENGTH }, (_, index) => {
        const letter = letters[index] ?? "";
        const state = states?.[index];

        const classes = ["tile"];
        if (letter !== "") classes.push("tile--filled");
        if (submitted) classes.push("tile--revealed");

        return (
          <div
            key={index}
            className={classes.join(" ")}
            // Drives the staggered reveal delay, purely in CSS.
            style={{ "--index": index } as CSSProperties}
            data-state={state}
            aria-label={
              letter === ""
                ? "blank"
                : state
                  ? `${letter}, ${STATE_LABELS[state]}`
                  : letter
            }
          >
            {letter}
          </div>
        );
      })}
    </div>
  );
}
