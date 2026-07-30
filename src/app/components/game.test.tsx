// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ANSWERS, WORD_LENGTH } from "../data/words";
import { MAX_GUESSES } from "../model/gameReducer";
import { Game } from "./game";

const ANSWER = "lemon";
/** Five valid guesses, none of them the answer. */
const WRONG_GUESSES = ["crane", "pious", "fudge", "witty", "blimp"];

/**
 * Forces `pickAnswer` to choose {@link ANSWER}.
 *
 * The component draws its answer on mount via `Math.random`, so pinning that is
 * enough to make the whole game deterministic without mocking modules.
 */
function pinAnswer(word: string) {
  const index = ANSWERS.indexOf(word);
  expect(index, `${word} should be in the answer pool`).toBeGreaterThanOrEqual(0);
  // The +0.5 keeps floating-point error from landing on a neighbouring index.
  vi.spyOn(Math, "random").mockReturnValue((index + 0.5) / ANSWERS.length);
}

/** Types a word on the physical keyboard. */
function type(word: string) {
  for (const letter of word) {
    fireEvent.keyDown(window, { key: letter });
  }
}

/** Types a word and presses Enter. */
function play(word: string) {
  type(word);
  fireEvent.keyDown(window, { key: "Enter" });
}

const tiles = () => document.querySelectorAll(".tile");
const letters = () => [...tiles()].map((tile) => tile.textContent).join("");

beforeEach(() => {
  pinAnswer(ANSWER);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("board layout", () => {
  it("renders the whole grid on first paint", () => {
    // The regression this guards: tile count used to be derived from the
    // answer's length, so the board rendered empty until an answer arrived.
    render(<Game />);
    expect(tiles()).toHaveLength(MAX_GUESSES * WORD_LENGTH);
  });

  it("starts with no tile scored", () => {
    render(<Game />);
    for (const tile of tiles()) {
      expect(tile.getAttribute("data-state")).toBeNull();
    }
  });
});

describe("typing", () => {
  it("fills the first row and deletes with Backspace", () => {
    render(<Game />);

    type("cra");
    expect(letters().startsWith("cra")).toBe(true);

    fireEvent.keyDown(window, { key: "Backspace" });
    expect(letters().startsWith("cr")).toBe(true);
    expect(letters().startsWith("cra")).toBe(false);
  });

  it("stops at the row length", () => {
    render(<Game />);
    type("cranes");
    // Every tile's text concatenated: the sixth letter must be dropped, not
    // spilled into the next row.
    expect(letters()).toBe("crane");
    expect(letters()).toHaveLength(WORD_LENGTH);
  });

  it("accepts input from the on-screen keyboard", () => {
    render(<Game />);

    fireEvent.click(screen.getByRole("button", { name: /^c(,|$)/i }));
    expect(letters().startsWith("c")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /backspace/i }));
    expect(letters().startsWith("c")).toBe(false);
  });

  it("offers Enter and Backspace on screen, so touch devices can play", () => {
    render(<Game />);
    expect(screen.getByRole("button", { name: /enter, submit guess/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /backspace/i })).toBeTruthy();
  });
});

describe("submitting", () => {
  it("rejects a word outside the dictionary and keeps the row", () => {
    render(<Game />);
    play("zzzzz");

    expect(screen.getByText("Not in word list")).toBeTruthy();
    expect(letters().startsWith("zzzzz")).toBe(true);
  });

  it("rejects a short word", () => {
    render(<Game />);
    play("cra");
    expect(screen.getByText(`Word must be ${WORD_LENGTH} letters`)).toBeTruthy();
  });

  it("scores a valid guess", () => {
    render(<Game />);
    play("crane");

    const scored = [...tiles()].slice(0, WORD_LENGTH).map((t) => t.getAttribute("data-state"));
    // `crane` against `lemon`: n and e are in the word, c/r/a are not.
    expect(scored).toEqual(["absent", "absent", "absent", "present", "present"]);
  });

  it("tints the on-screen keyboard from the guess", () => {
    render(<Game />);
    play("crane");

    expect(screen.getByRole("button", { name: /^c,/i }).getAttribute("data-state")).toBe("absent");
    expect(screen.getByRole("button", { name: /^e,/i }).getAttribute("data-state")).toBe("present");
  });
});

describe("the ?answer override", () => {
  /** Sets the query string jsdom reports, without navigating. */
  function setQuery(query: string) {
    window.history.replaceState({}, "", `/${query}`);
  }

  afterEach(() => setQuery(""));

  it("pins the answer, beating the random pick", () => {
    // `pinAnswer` in beforeEach makes the random draw return `lemon`; the URL
    // must win, so guessing `abbey` is what wins the game.
    setQuery("?answer=abbey");
    render(<Game />);

    play("abbey");
    expect(screen.getByText("You win!")).toBeTruthy();
  });

  it("tolerates case and surrounding whitespace", () => {
    setQuery("?answer=%20ABBEY%20");
    render(<Game />);

    play("abbey");
    expect(screen.getByText("You win!")).toBeTruthy();
  });

  it("still applies after starting another game, so a case can be replayed", () => {
    setQuery("?answer=abbey");
    render(<Game />);

    play("abbey");
    act(() => {
      // Scoped to the dialog: the header carries a "New game" button too.
      within(screen.getByRole("dialog")).getByRole("button", { name: /new game/i }).click();
    });

    play("abbey");
    expect(screen.getByText("You win!")).toBeTruthy();
  });

  it("falls back to a random answer when the word is not an accepted guess", () => {
    // An answer the player could never type would make the game unwinnable.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setQuery("?answer=zzzzz");
    render(<Game />);

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("zzzzz"));
    // Fell back to the pinned random draw.
    play(ANSWER);
    expect(screen.getByText("You win!")).toBeTruthy();
  });

  it("reproduces the duplicate-letter case by hand", () => {
    // The whole point of the override: `lemon` has a single L, so guessing
    // `alley` must light exactly one of the two L tiles.
    setQuery("?answer=lemon");
    render(<Game />);

    play("alley");

    const scored = [...tiles()].slice(0, WORD_LENGTH).map((t) => t.getAttribute("data-state"));
    expect(scored).toEqual(["absent", "present", "absent", "present", "absent"]);
  });
});

describe("end of game", () => {
  it("announces a win", () => {
    render(<Game />);
    play(ANSWER);

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("You win!")).toBeTruthy();
  });

  it("wins on the final guess instead of declaring a loss", () => {
    // The regression this guards: filling the board while also matching the
    // answer used to show "You lose", because the loss check ran last.
    render(<Game />);
    for (const guess of WRONG_GUESSES) {
      play(guess);
      expect(screen.queryByRole("dialog")).toBeNull();
    }

    play(ANSWER);

    expect(screen.getByText("You win!")).toBeTruthy();
    expect(screen.queryByText("You lose")).toBeNull();
  });

  it("announces a loss and reveals the word", () => {
    render(<Game />);
    for (const guess of [...WRONG_GUESSES, "swore"]) {
      play(guess);
    }

    expect(screen.getByText("You lose")).toBeTruthy();
    expect(screen.getByText(ANSWER)).toBeTruthy();
  });

  it("keeps a letter's green hint when a later guess misplaces it", () => {
    // The regression this guards: keyboard hints used to be overwritten rather
    // than merged, so a green letter could revert to yellow or grey.
    cleanup();
    vi.restoreAllMocks();
    pinAnswer("cheek");
    render(<Game />);

    play("creek"); // e lands on both of cheek's e positions
    const keyE = () => screen.getByRole("button", { name: /^e,/i });
    expect(keyE().getAttribute("data-state")).toBe("correct");

    play("eerie"); // e appears three times, none in position
    expect(keyE().getAttribute("data-state")).toBe("correct");
  });

  it("dismisses the result dialog on Escape and starts a new game on request", () => {
    render(<Game />);
    play(ANSWER);
    expect(screen.getByRole("dialog")).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    act(() => {
      screen.getByRole("button", { name: /new game/i }).click();
    });
    // A fresh board: every tile blank again.
    expect(letters()).toBe("");
  });
});
