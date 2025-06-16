import { JSX } from 'react';
import { GuessState } from '../model/enums';
import { isGreen, isYellow } from '../model/gameLogic';

import './guess.scss';

/**
 * The properties passed to a Guess component. This componenet displays the current guess or past
 * guesses made by the user.
 * 
 * @property {GuessState} state - State that indicates whether the guess is currently being used by 
 * 								  the user, already submitted, or a future guess.
 * @property {string} word - The correct word all guesses are compared to.
 * @property {string} curGuess - The current guess the user has typed or is typing.
 * @property {string} submittedGuess - The final word the user submitted.
 */
interface GuessProps {
	state: GuessState;
	word: string;
	curGuess: string;
	submittedGuess: string;
}

/**
 * Creates a Guess component. A guess component is a row of letters that the user can type letter into.
 * A guess component can also display past guesses with green, yellow, or gray letter boxes that indicate 
 * how accruate that guess was.
 * 
 * @param {GuessProps} props - The properties that are passed down into the guess component.
 * @returns {JSX.Element}
 */
function Guess(props: GuessProps): JSX.Element {

	return <div className='guess'>
		{Array.from({length: props.word.length}, (a, i) => i).map((i: number) => {
			const letter = props.state === GuessState.SUBMITTED
				? props.submittedGuess.charAt(i)
				: props.state === GuessState.CURRENT
					? props.curGuess.charAt(i)
					: "";

			let className = "guess-block";
			if (props.state === GuessState.SUBMITTED) {
				if (isGreen(i, letter, props.word)) {
					className += "-green";
				} else if (isYellow(i, props.submittedGuess, props.word)) {
					className += "-yellow";
				} else if (props.state === GuessState.SUBMITTED) {
					className += "-gray";
				}
			}
			 else {
				className += "-white";
			}
			
			return <div key={i} className={className}>
				{
					letter
				}
			</div>
		})}
	</div>
}

export { Guess };