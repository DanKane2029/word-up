import { useState, useEffect } from "react";
import { Guess } from "./guess";
import { Keyboard } from "./keyboard";
import { GuessState, LetterState, PopUpState, SpecialKey } from "../model/enums";
import { isGreen, isYellow } from "../model/gameLogic";

import './game.scss';

/**
 * This function generates a Game component which is the parent component to all the
 * components in the Word-Up game and hosts all the functionality in the game.
 * 
 * @returns {JSX.Element}
 */
function Game() {

	const maxWordLength = 5;
	const maxNumGuesses = 6;

	const [correctWord, setCorrectWord] = useState("");
	const [curGuessStr, setCurGuessStr] = useState("");
	const [curGuessIndex, setCurGuessIndex] = useState(0);
	const [pastGuesses, setPastGuesses] = useState<string[]>([]);
	const [popUpState, setPopUpState] = useState(PopUpState.NONE);

	/**
	 * Generates a map with every letter as a key and the values are white letter state.
	 * 
	 * @returns {Map<string, LetterState>}
	 */
	const createBlankLetterStates = (): Map<string, LetterState> => {
		const lettersMap: Map<string, LetterState> = new Map();
		const letters = [
			"A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M",
			"N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"
		];
		letters.forEach((letter: string) => {
			lettersMap.set(letter, LetterState.WHITE);
		});
		return lettersMap;
	}

	const [letterStates, setLetterStates] = useState<Map<string, LetterState>>(
		createBlankLetterStates()
	);

	// get the initial word from the word api
	useEffect(() => {
		fetch(`/api/word/${maxWordLength}`)
			.then((res) => res.json())
			.then((value) => {
				const correctWord = value["word"];
				console.log(correctWord);
				setCorrectWord(correctWord.toUpperCase());
			})
	}, []);

	// Add the keyup callback to handle key presses that add or remove letters from a guess
	// or sumbit a guess.
	useEffect(() => {
		const handleKeyboardEvent = (event: KeyboardEvent) => {
			const key = event.key.toUpperCase();
			if (key === SpecialKey.BACKSPACE || key === SpecialKey.DELETE) {
				if (curGuessStr.length > 0) {
					setCurGuessStr(curGuessStr.slice(0, -1))
				}
			} else if (curGuessStr.length < maxWordLength && /^[a-zA-Z]+$/.test(key) && key.length === 1) {
				setCurGuessStr(curGuessStr + key);
			} else if (key === SpecialKey.ENTER) {
				submitGuess()
			}
		};

		document.addEventListener('keyup', handleKeyboardEvent);

		return () => {
			document.removeEventListener('keyup', handleKeyboardEvent);
		}
	})

	/**
	 * Renders the pop ups that tell the user information during the game.
	 * 
	 * @param {PopUpState} popUpState - The current pop-up state.
	 * @returns {JSX.Element} 
	 */
	const renderPopUp = (popUpState: PopUpState) => {
		switch (popUpState) {
			case PopUpState.NOT_A_WORD:
				return <div className="pop-up-container">
					<div className="not-a-word">WORD NOT IN WORD LIST</div>
				</div>

			case PopUpState.WORD_TOO_SHORT:
				return <div className="pop-up-container">
					<div className="not-a-word">WORD MUST BE {maxWordLength} LETTERS LONG</div>
				</div>
			
			case PopUpState.YOU_WIN:
				return <div className="pop-up-container">
					<div className="win">
						<div className="win-text">YOU WIN!</div>
						<button className="reset-button" onClick={resetGame}>NEW GAME</button>
					</div>
				</div>

			case PopUpState.YOU_LOSE:
				return <div className="pop-up-container">
					<div className="lose">
						<div className="lose-text">YOU LOSE!</div>
						<div className="lose-text">CORRECT WORD WAS {correctWord}</div>
						<button className="reset-button" onClick={resetGame}>NEW GAME</button>
					</div>
				</div>
			
			default:
				return <></>
		}
	}

	/**
	 * Checks if the current guess is valid and correct or not. Sets the the pop-up value depending
	 * on the guess submitted.
	 * 
	 */
	const submitGuess = async () => {
		// if a guess was recently submitted this blocks submitting another guess for a brief amount of time.
		if (popUpState !== PopUpState.NONE) {
			return;
		}

		// if the guess is too short notifty the user
		if (curGuessStr.length < maxWordLength) {
			setPopUpState(PopUpState.WORD_TOO_SHORT);
			setTimeout(() => {
				setPopUpState(PopUpState.NONE);
			}, 1200);
			return;
		}

		// uses the word api to check if the word is in the word list
		const isWord: boolean = await fetch(`/api/word/${maxWordLength}/check/${curGuessStr}`)
			.then((res) => res.json())
			.then((value) => {
				return value["isWord"];
			});

		// if the word is valid set each letter to gray, yellow, or green
		if (isWord) {
			let correctLetterCount = 0;
			curGuessStr.split('').forEach((letter: string, index: number) => {
				if (isGreen(index, letter, correctWord)) {
					letterStates.set(letter, LetterState.GREEN);
					correctLetterCount++;
				} else if (isYellow(index, curGuessStr, correctWord)) {
					letterStates.set(letter, LetterState.YELLOW);
				} else {
					letterStates.set(letter, LetterState.GRAY);
				}
			});

			// set state values after submitting a guess
			setCurGuessIndex(curGuessIndex + 1);
			setPastGuesses([...pastGuesses, curGuessStr]);
			setCurGuessStr("");
			setLetterStates(new Map(letterStates));

			if (correctLetterCount >= maxWordLength) {
				setPopUpState(PopUpState.YOU_WIN);
			}

			if (curGuessIndex >= maxNumGuesses - 1) {
				setPopUpState(PopUpState.YOU_LOSE);
			}
		} else {
			setPopUpState(PopUpState.NOT_A_WORD);
			setTimeout(() => {
				setPopUpState(PopUpState.NONE);
			}, 1200);
			return;
		}
	}

	/**
	 * Deletes a letter from the current guess.
	 */
	const deleteLetter = () => {
		const keyboardEvent = new KeyboardEvent('keyup', {
			key: SpecialKey.BACKSPACE
		});
		document.dispatchEvent(keyboardEvent);
	}

	/**
	 * Resets the game to its initial state with a new corrent word.
	 */
	const resetGame = async () => {
		fetch(`/api/word/${maxWordLength}`)
			.then((res) => res.json())
			.then((value) => {
				const correctWord = value["word"];
				setCorrectWord(correctWord.toUpperCase());
			});
		
		setCurGuessStr("");
		setCurGuessIndex(0);
		setPastGuesses([]);
		setLetterStates(createBlankLetterStates());
		setPopUpState(PopUpState.NONE);
	}
	
	return <>
		<div className="title">
			Word-Up
		</div>
		<div className="guess-list">
			{Array.from({length: maxNumGuesses}, (a, i) => i).map((i: number) => {
				const guessState = i < curGuessIndex 
					? GuessState.SUBMITTED
					: i === curGuessIndex
						? GuessState.CURRENT
						: GuessState.NOT_SUBMITTED;
				
				return <Guess key={i} word={correctWord} state={guessState} curGuess={curGuessStr} submittedGuess={pastGuesses[i]}></Guess>
			})}
			<button onClick={submitGuess}></button>
		</div>
		<div className="keyboard">
			<Keyboard letterMap={letterStates}></Keyboard>
		</div>
		<div className="controls">
			<button className="reset-button" onClick={resetGame}>Reset</button>
			<button className="back-button" onClick={deleteLetter}>Back</button>
			<button className="submit-button" onClick={submitGuess}>Submit</button>
		</div>
		<div>{renderPopUp(popUpState)}</div>
	</>
}

export { Game };
