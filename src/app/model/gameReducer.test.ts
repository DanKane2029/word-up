import { describe, expect, it } from "vitest";

import { VALID_GUESSES, WORD_LENGTH } from "../data/words";
import {
  gameReducer,
  initialState,
  MAX_GUESSES,
  pickAnswer,
  type GameAction,
  type GameState,
} from "./gameReducer";
import { scoreGuess } from "./scoring";

/** Valid guesses used as fixtures. Guarded by a test below. */
const WRONG_GUESSES = ["crane", "pious", "fudge", "witty", "blimp"] as const;
const ANSWER = "lemon";

/** Applies a sequence of actions, oldest first. */
function apply(state: GameState, ...actions: GameAction[]): GameState {
  return actions.reduce(gameReducer, state);
}

/** Types a word into the current row without submitting it. */
function type(state: GameState, word: string): GameState {
  return apply(state, ...[...word].map((letter): GameAction => ({ type: "addLetter", letter })));
}

/** Types a word and submits it. */
function play(state: GameState, word: string): GameState {
  return gameReducer(type(state, word), { type: "submit" });
}

/** A game in progress with a known answer. */
function started(answer = ANSWER): GameState {
  return gameReducer(initialState, { type: "newGame", answer });
}

describe("fixtures", () => {
  it("uses words the dictionary actually accepts", () => {
    for (const word of [ANSWER, ...WRONG_GUESSES]) {
      expect(VALID_GUESSES.has(word), `${word} should be a valid guess`).toBe(true);
      expect(word).toHaveLength(WORD_LENGTH);
    }
    // The "wrong" guesses must really be wrong, or the end-of-game tests lie.
    expect(WRONG_GUESSES).not.toContain(ANSWER);
    expect(WRONG_GUESSES).toHaveLength(MAX_GUESSES - 1);
  });
});

describe("pickAnswer", () => {
  it("returns a word that is itself a legal guess", () => {
    for (let i = 0; i < 25; i += 1) {
      const answer = pickAnswer();
      expect(answer).toMatch(/^[a-z]+$/);
      expect(answer).toHaveLength(WORD_LENGTH);
      expect(VALID_GUESSES.has(answer)).toBe(true);
    }
  });
});

describe("input handling", () => {
  it("ignores input before a game has started", () => {
    expect(gameReducer(initialState, { type: "addLetter", letter: "a" })).toBe(initialState);
    expect(gameReducer(initialState, { type: "submit" })).toBe(initialState);
  });

  it("accumulates letters and lowercases them", () => {
    expect(type(started(), "CRaNe").current).toBe("crane");
  });

  it("stops accepting letters once the row is full", () => {
    const full = type(started(), "crane");
    expect(gameReducer(full, { type: "addLetter", letter: "s" }).current).toBe("crane");
  });

  it("ignores keys that are not single letters", () => {
    const state = started();
    for (const letter of ["1", "-", "", "ab", "é"]) {
      expect(gameReducer(state, { type: "addLetter", letter }).current).toBe("");
    }
  });

  it("deletes the last letter and no-ops on an empty row", () => {
    expect(gameReducer(type(started(), "cra"), { type: "deleteLetter" }).current).toBe("cr");
    const empty = started();
    expect(gameReducer(empty, { type: "deleteLetter" })).toBe(empty);
  });
});

describe("rejected submissions", () => {
  it("refuses a short guess with a toast and keeps the row", () => {
    const state = gameReducer(type(started(), "cra"), { type: "submit" });
    expect(state.toast?.message).toMatch(new RegExp(`${WORD_LENGTH} letters`));
    expect(state.current).toBe("cra");
    expect(state.guesses).toHaveLength(0);
  });

  it("refuses a word outside the dictionary", () => {
    const state = gameReducer(type(started(), "zzzzz"), { type: "submit" });
    expect(state.toast?.message).toBe("Not in word list");
    expect(state.current).toBe("zzzzz");
    expect(state.guesses).toHaveLength(0);
  });

  it("gives repeated toasts distinct ids so the view can retrigger", () => {
    const once = gameReducer(type(started(), "zzzzz"), { type: "submit" });
    const twice = gameReducer(once, { type: "submit" });
    expect(twice.toast?.id).not.toBe(once.toast?.id);
  });

  it("clears a toast on dismissal", () => {
    const toasted = gameReducer(type(started(), "zzzzz"), { type: "submit" });
    expect(gameReducer(toasted, { type: "dismissToast" }).toast).toBeNull();
  });
});

describe("accepted submissions", () => {
  it("records the guess and clears the row", () => {
    const state = play(started(), "crane");
    expect(state.guesses).toEqual(["crane"]);
    expect(state.current).toBe("");
    expect(state.status).toBe("playing");
  });

  it("accumulates keyboard hints across guesses", () => {
    const state = play(play(started(), "crane"), "lemon");
    // `lemon` is the answer, so all five of its letters end up correct.
    for (const letter of "lemon") {
      expect(state.keyboard.get(letter)).toBe("correct");
    }
    // `crane` contributed hints too: c, r are absent from `lemon`.
    expect(state.keyboard.get("c")).toBe("absent");
    expect(state.keyboard.get("r")).toBe("absent");
  });

  it("never downgrades a keyboard hint earned earlier", () => {
    // The regression this guards: a letter shown green used to revert to
    // yellow or grey when a later guess happened to misplace it.
    let state = started("cheek");

    state = play(state, "creek"); // e lands on both of cheek's e positions
    expect(state.keyboard.get("e")).toBe("correct");

    state = play(state, "eerie"); // e appears three times, none in position
    expect(scoreGuess("eerie", "cheek")).not.toContain("correct");
    expect(state.keyboard.get("e")).toBe("correct");
  });
});

describe("end of game", () => {
  it("wins when the answer is guessed", () => {
    const state = play(started(), ANSWER);
    expect(state.status).toBe("won");
  });

  it("wins on the final guess rather than reporting a loss", () => {
    // The regression this guards: filling the board and matching the answer on
    // the same turn used to report a loss, because the loss check ran last.
    let state = started();
    for (const guess of WRONG_GUESSES) {
      state = play(state, guess);
      expect(state.status).toBe("playing");
    }
    expect(state.guesses).toHaveLength(MAX_GUESSES - 1);

    state = play(state, ANSWER);
    expect(state.guesses).toHaveLength(MAX_GUESSES);
    expect(state.status).toBe("won");
  });

  it("loses after the last guess is wrong", () => {
    let state = started();
    for (const guess of [...WRONG_GUESSES, "swore"]) {
      state = play(state, guess);
    }
    expect(state.guesses).toHaveLength(MAX_GUESSES);
    expect(state.status).toBe("lost");
  });

  it("ignores all input once the game is over", () => {
    const won = play(started(), ANSWER);
    expect(gameReducer(won, { type: "addLetter", letter: "a" })).toBe(won);
    expect(gameReducer(won, { type: "deleteLetter" })).toBe(won);
    expect(gameReducer(won, { type: "submit" })).toBe(won);
  });

  it("resets cleanly for a new game", () => {
    const finished = play(started(), ANSWER);
    const fresh = gameReducer(finished, { type: "newGame", answer: "crane" });

    expect(fresh.answer).toBe("crane");
    expect(fresh.status).toBe("playing");
    expect(fresh.guesses).toEqual([]);
    expect(fresh.current).toBe("");
    expect(fresh.keyboard.size).toBe(0);
    expect(fresh.toast).toBeNull();
  });
});
