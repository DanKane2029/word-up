/**
 * How a single letter of a submitted guess relates to the answer.
 *
 * - `correct` — right letter, right position.
 * - `present` — the letter is in the answer, but not at this position.
 * - `absent`  — the letter is not in the answer, or every copy of it is
 *               already accounted for by other tiles in this guess.
 */
export type TileState = "correct" | "present" | "absent";

/**
 * Ordering used when a letter earns different states across several guesses.
 * A letter already known to be `correct` must never fall back to `present`.
 */
const PRECEDENCE: Record<TileState, number> = {
  absent: 0,
  present: 1,
  correct: 2,
};

/**
 * Scores a guess against the answer, one state per letter.
 *
 * Duplicate letters are the whole difficulty here, and they need two passes.
 * Each letter of the answer can only be "claimed" once, so exact matches are
 * resolved first and each one consumes its letter from the pool; only then can
 * the remaining tiles claim what is left over. A single pass would mark a
 * letter `present` even when its only copy in the answer is already matched
 * exactly somewhere else.
 *
 * Example — answer `lemon`, guess `alley`: the answer has one `l`, claimed by
 * neither pass-1 position, so exactly one of the two `l` tiles comes back
 * `present` and the other `absent`.
 *
 * @param guess - The submitted word.
 * @param answer - The word being guessed. Must be the same length as `guess`.
 * @returns One {@link TileState} per letter of `guess`.
 */
export function scoreGuess(guess: string, answer: string): TileState[] {
  if (guess.length !== answer.length) {
    throw new Error(
      `scoreGuess: guess "${guess}" (${guess.length}) and answer "${answer}" ` +
        `(${answer.length}) must be the same length`,
    );
  }

  const states: TileState[] = new Array(guess.length).fill("absent");

  // Pass 1: exact matches. Every answer letter that is *not* matched exactly
  // stays in the pool for pass 2.
  const unclaimed = new Map<string, number>();
  for (let i = 0; i < answer.length; i += 1) {
    if (guess[i] === answer[i]) {
      states[i] = "correct";
    } else {
      unclaimed.set(answer[i], (unclaimed.get(answer[i]) ?? 0) + 1);
    }
  }

  // Pass 2: misplaced letters claim leftovers, left to right.
  for (let i = 0; i < guess.length; i += 1) {
    if (states[i] === "correct") continue;

    const remaining = unclaimed.get(guess[i]) ?? 0;
    if (remaining > 0) {
      states[i] = "present";
      unclaimed.set(guess[i], remaining - 1);
    }
  }

  return states;
}

/**
 * Folds a scored guess into the running per-letter state of the on-screen
 * keyboard.
 *
 * Keyboard hints accumulate across the whole game, so a letter only ever moves
 * *up* the {@link PRECEDENCE} ladder. Without that guard a letter shown green
 * in an early guess would visibly regress to yellow or grey later on, throwing
 * away information the player has already earned.
 *
 * @param previous - Letter states so far; not mutated.
 * @param guess - The guess that was just submitted.
 * @param states - Result of {@link scoreGuess} for that guess.
 * @returns A new map with the guess folded in.
 */
export function mergeKeyboardStates(
  previous: ReadonlyMap<string, TileState>,
  guess: string,
  states: readonly TileState[],
): Map<string, TileState> {
  const merged = new Map(previous);

  states.forEach((state, index) => {
    const letter = guess[index];
    const existing = merged.get(letter);
    if (existing === undefined || PRECEDENCE[state] > PRECEDENCE[existing]) {
      merged.set(letter, state);
    }
  });

  return merged;
}
