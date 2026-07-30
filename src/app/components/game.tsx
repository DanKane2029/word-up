"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type JSX,
} from "react";

import { WORD_LENGTH } from "../data/words";
import {
  gameReducer,
  initialState,
  MAX_GUESSES,
  nextAnswer,
  type GameState,
} from "../model/gameReducer";
import { scoreGuess } from "../model/scoring";
import { Guess } from "./guess";
import { BACKSPACE_KEY, ENTER_KEY, Keyboard } from "./keyboard";

import "./game.scss";

/** How long a rejected-guess message stays on screen. */
const TOAST_DURATION_MS = 1500;

/**
 * Builds the sentence a screen reader hears after each event, since the visual
 * board conveys progress through colour alone.
 */
function describe(state: GameState): string {
  switch (state.status) {
    case "loading":
      return "Loading.";
    case "won":
      return `You win. The word was ${state.answer}. Solved in ${state.guesses.length} of ${MAX_GUESSES} guesses.`;
    case "lost":
      return `You lose. The word was ${state.answer}.`;
    default:
      return `Guess ${state.guesses.length + 1} of ${MAX_GUESSES}.`;
  }
}

/**
 * The whole game: board, keyboard, and end-of-game dialog.
 *
 * All state lives in {@link gameReducer}, so this component only wires input
 * sources to `dispatch` and renders the result.
 */
export function Game(): JSX.Element {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  const dialogButtonRef = useRef<HTMLButtonElement>(null);

  const newGame = useCallback(() => {
    dispatch({ type: "newGame", answer: nextAnswer() });
  }, []);

  /**
   * Routes a key name — from a physical keypress or an on-screen button — to an
   * action. Both paths share this so the two can never drift apart.
   */
  const handleKey = useCallback((key: string) => {
    if (key === ENTER_KEY) {
      dispatch({ type: "submit" });
    } else if (key === BACKSPACE_KEY) {
      dispatch({ type: "deleteLetter" });
    } else if (/^[a-zA-Z]$/.test(key)) {
      dispatch({ type: "addLetter", letter: key });
    }
  }, []);

  // The answer is drawn on mount rather than during render: this page is
  // prerendered at build time, so choosing it during render would bake one word
  // into the deployed HTML for every visitor and leak it in the page source.
  useEffect(() => {
    newGame();
  }, [newGame]);

  // `dispatch` is stable, so the listener is installed exactly once — the
  // reducer sees current state without this effect needing to depend on it.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Let browser shortcuts through untouched.
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      // A focused button already turns Enter and Space into a click; handling
      // the keypress here as well would submit the same guess twice.
      if (event.target instanceof HTMLElement && event.target.closest("button")) return;

      if (event.key === ENTER_KEY || event.key === BACKSPACE_KEY || /^[a-zA-Z]$/.test(event.key)) {
        // Backspace would otherwise navigate back in some browsers.
        event.preventDefault();
        handleKey(event.key);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleKey]);

  // Toasts clear themselves. Keying the effect on the toast's id restarts the
  // timer when the same message fires twice in a row.
  useEffect(() => {
    if (state.toast === null) return;

    const timer = setTimeout(() => dispatch({ type: "dismissToast" }), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [state.toast]);

  const finished = state.status === "won" || state.status === "lost";

  // The result dialog covers the board, so it can be dismissed to look back over
  // the finished grid. "New game" in the header keeps that from being a dead end.
  const [resultOpen, setResultOpen] = useState(false);
  useEffect(() => {
    setResultOpen(finished);
  }, [finished]);

  useEffect(() => {
    if (!resultOpen) return;

    // Move focus into the dialog so keyboard and screen-reader users land on it
    // rather than being left behind on the board.
    dialogButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setResultOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [resultOpen]);

  const scores = useMemo(
    () => state.guesses.map((guess) => scoreGuess(guess, state.answer)),
    [state.guesses, state.answer],
  );

  return (
    <div className="app">
      <header className="header">
        {/* The bar is full width; this keeps its contents on the game column. */}
        <div className="header__inner">
          <h1 className="header__title">Word-Up</h1>
          <button type="button" className="header__action" onClick={newGame}>
            New game
          </button>
        </div>
      </header>

      <main className="game">
        <div
          className="board"
          style={{ "--cols": WORD_LENGTH, "--rows": MAX_GUESSES } as CSSProperties}
        >
          {Array.from({ length: MAX_GUESSES }, (_, row) => {
            const submitted = row < state.guesses.length;
            const active = row === state.guesses.length;

            return (
              <Guess
                key={row}
                letters={submitted ? state.guesses[row] : active ? state.current : ""}
                states={submitted ? scores[row] : null}
                invalid={active && state.toast !== null}
              />
            );
          })}
        </div>

        <Keyboard letterStates={state.keyboard} onKey={handleKey} />
      </main>

      <footer className="footer">
        <a href="https://github.com/DanKane2029/word-up" target="_blank" rel="noopener noreferrer">
          Source on GitHub
        </a>
      </footer>

      {/* Progress is otherwise conveyed only by tile colour. */}
      <p className="sr-only" role="status" aria-live="polite">
        {describe(state)}
      </p>

      {state.toast !== null && (
        <div className="toast" role="status" aria-live="polite" key={state.toast.id}>
          {state.toast.message}
        </div>
      )}

      {resultOpen && (
        <div className="overlay">
          <div
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="result-heading"
          >
            <h2 className="dialog__heading" id="result-heading">
              {state.status === "won" ? "You win!" : "You lose"}
            </h2>
            <p className="dialog__detail">
              {state.status === "won" ? (
                <>
                  Solved in {state.guesses.length}{" "}
                  {state.guesses.length === 1 ? "guess" : "guesses"}.
                </>
              ) : (
                <>
                  The word was <strong>{state.answer}</strong>.
                </>
              )}
            </p>
            <button
              type="button"
              className="dialog__action"
              onClick={newGame}
              ref={dialogButtonRef}
            >
              New game
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
