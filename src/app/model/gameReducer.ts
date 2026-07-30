import { ANSWERS, VALID_GUESSES, WORD_LENGTH } from "../data/words";
import { mergeKeyboardStates, scoreGuess, type TileState } from "./scoring";

/** Guesses allowed before the game is lost. */
export const MAX_GUESSES = 6;

/**
 * Whether the game is accepting input, and if not, why.
 *
 * `loading` covers the first client render only. The site is prerendered at
 * build time, so the answer cannot be chosen during render — that would bake a
 * single word into the deployed HTML for every visitor (and leak it in the page
 * source). It is drawn on mount instead, and until then there is no answer to
 * score against.
 */
export type GameStatus = "loading" | "playing" | "won" | "lost";

/** A transient message shown over the board, e.g. for a rejected guess. */
export interface Toast {
  message: string;
  /**
   * Increments with every toast. Repeating the same message needs a changing
   * identity so the view can restart its reveal animation and its dismiss timer.
   */
  id: number;
}

export interface GameState {
  /** The word to find, lowercase. Empty while `status` is `loading`. */
  answer: string;
  /** Submitted guesses, oldest first. */
  guesses: string[];
  /** The guess being typed, not yet submitted. */
  current: string;
  /** Best-known state per letter, for the on-screen keyboard. */
  keyboard: ReadonlyMap<string, TileState>;
  status: GameStatus;
  toast: Toast | null;
  /** Toasts issued so far; seeds {@link Toast.id}. */
  toastCount: number;
}

export type GameAction =
  /** Append a letter to the current guess. Ignored when the row is full. */
  | { type: "addLetter"; letter: string }
  /** Remove the last letter of the current guess. */
  | { type: "deleteLetter" }
  /** Validate and score the current guess. */
  | { type: "submit" }
  /** Start a fresh game with the given answer. */
  | { type: "newGame"; answer: string }
  /** Clear the active toast. */
  | { type: "dismissToast" };

export const initialState: GameState = {
  answer: "",
  guesses: [],
  current: "",
  keyboard: new Map(),
  status: "loading",
  toast: null,
  toastCount: 0,
};

/**
 * Picks a random answer from the curated pool.
 *
 * Impure, so it lives outside the reducer: callers pass the result in via
 * `newGame`, which keeps the reducer itself deterministic and testable.
 */
export function pickAnswer(): string {
  return ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
}

/** Query parameter that pins the answer during development. */
const ANSWER_PARAM = "answer";

/**
 * The answer to start a game with.
 *
 * In development, `?answer=lemon` pins it, which is the only practical way to
 * reproduce a specific case by hand — duplicate letters above all, since the
 * answer is deliberately not logged anywhere. The override is re-applied on
 * every new game while the parameter is present, so a case can be replayed.
 *
 * `process.env.NODE_ENV` is inlined at build time, so this whole branch is
 * eliminated from the production bundle: the deployed game cannot be rigged, and
 * the parameter is not even read there.
 */
export function nextAnswer(): string {
  if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") {
    const requested = new URLSearchParams(window.location.search).get(ANSWER_PARAM);

    if (requested !== null) {
      const answer = requested.trim().toLowerCase();

      // The answer must be a legal guess, or the player could never type it.
      if (VALID_GUESSES.has(answer)) return answer;

      console.warn(
        `Ignoring ?${ANSWER_PARAM}=${requested}: not an accepted ${WORD_LENGTH}-letter guess.`,
      );
    }
  }

  return pickAnswer();
}

/**
 * Attaches a toast to a state without disturbing anything else.
 */
function withToast(state: GameState, message: string): GameState {
  return {
    ...state,
    toast: { message, id: state.toastCount + 1 },
    toastCount: state.toastCount + 1,
  };
}

/**
 * The single source of truth for game progression.
 *
 * Centralising every transition here is what makes the end-of-game rules
 * unambiguous: a guess that both fills the board *and* matches the answer is a
 * win, because `won` is evaluated before `lost` below.
 */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "newGame":
      return {
        ...initialState,
        answer: action.answer,
        status: "playing",
        // Preserved so a toast dismissal from the previous game cannot collide
        // with a new toast's identity.
        toastCount: state.toastCount,
      };

    case "addLetter": {
      if (state.status !== "playing") return state;
      if (state.current.length >= WORD_LENGTH) return state;

      const letter = action.letter.toLowerCase();
      if (!/^[a-z]$/.test(letter)) return state;

      return { ...state, current: state.current + letter };
    }

    case "deleteLetter": {
      if (state.status !== "playing") return state;
      if (state.current.length === 0) return state;

      return { ...state, current: state.current.slice(0, -1) };
    }

    case "submit": {
      if (state.status !== "playing") return state;

      if (state.current.length < WORD_LENGTH) {
        return withToast(state, `Word must be ${WORD_LENGTH} letters`);
      }
      if (!VALID_GUESSES.has(state.current)) {
        return withToast(state, "Not in word list");
      }

      const guesses = [...state.guesses, state.current];
      const states = scoreGuess(state.current, state.answer);
      const won = state.current === state.answer;

      return {
        ...state,
        guesses,
        current: "",
        keyboard: mergeKeyboardStates(state.keyboard, state.current, states),
        // Order matters: a winning final guess is a win, not a loss.
        status: won ? "won" : guesses.length >= MAX_GUESSES ? "lost" : "playing",
        toast: null,
      };
    }

    case "dismissToast":
      return state.toast === null ? state : { ...state, toast: null };

    default:
      return state;
  }
}
