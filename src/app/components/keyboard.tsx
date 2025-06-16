import { JSX } from 'react';
import { LetterState } from '@/app/model/enums';

import "./keyboard.scss";

/**
 * Defines the properties passed to a Keyboard component.
 * 
 * @property {Map<string, LetterState>} letterMap - A map that stores the letter states for each letter on the keyboard.
 */
interface KeyboardProps {
	letterMap: Map<string, LetterState>;
}

/**
 * Generates a Keyboard component that the user can click on to add letters to the current guess.
 * It also colors previously submitted letters green, yellow, or gray depending on if they are in
 * the correct word or not.
 * 
 * @param {KeyboardProps} props - The props passed into the component.
 * @returns {JSX.Element}
 */
function Keyboard(props: KeyboardProps): JSX.Element {

	/**
	 * This functions that maps a letter state to the css class name to color the letter squares. 
	 * 
	 * @param {LetterState | undefined} letterState - the Letter State of the letter if undefined the letter is colored white.
	 * @returns {string}
	 */
	function getLetterClass(letterState: LetterState | undefined): string {
		switch (letterState) {
			case LetterState.GREEN:
				return "keyboard-letter-green";
			case LetterState.YELLOW:
				return "keyboard-letter-yellow";
			case LetterState.GRAY:
				return "keyboard-letter-gray";
			default:
				return "keyboard-letter-white";
		}
	}
	
	/**
	 * Sends a keyboard event with the given letter as the key value when a keyboard letter is clicked on.
	 * 
	 * @param {string} letter - The letter that was pressed in the event.
	 */
	function sendKeyboardEvent(letter: string): void {
		const keyboardEvent = new KeyboardEvent('keyup', {
			key: letter
		});
		document.dispatchEvent(keyboardEvent);
	}

	return <>
		<div className="keyboard-row">
			{["QWERTYUIOP".split('').map((letter: string) => {
				return <div 
					key={letter}
					className={getLetterClass(props.letterMap.get(letter))}
					onClick={() => sendKeyboardEvent(letter)}
				>{letter}</div>
			})]}
		</div>
		<div className="keyboard-row">
			{["ASDFGHJKL".split('').map((letter: string) => {
				return <div 
					key={letter}
					className={getLetterClass(props.letterMap.get(letter))}
					onClick={() => sendKeyboardEvent(letter)}
				>{letter}</div>
			})]}
		</div>
		<div className="keyboard-row">
			{["ZXCVBNM".split('').map((letter: string) => {
				return <div
					key={letter}
					className={getLetterClass(props.letterMap.get(letter))}
					onClick={() => sendKeyboardEvent(letter)}
				>{letter}</div>
			})]}
		</div>
	</>
}

export {Keyboard};