/**
 * Defines the state of the guesses a user can submit.
 */
enum GuessState {
	SUBMITTED,
	CURRENT,
	NOT_SUBMITTED
}

/**
 * Defines all the colors a letter square can be.
 */
enum LetterState {
	GREEN,
	YELLOW,
	GRAY,
	WHITE
}

/**
 * Defines the end state for a game.
 */
enum GameResult {
	WIN,
	LOSS
}

/**
 * Defines the key values besides individual letters.
 * ENTER and BACKSPACE delete letters from current guesses and ENTER submits a guess.
 */
enum SpecialKey {
	ENTER = "ENTER",
	BACKSPACE = "BACKSPACE",
	DELETE = "DELETE",
}

/**
 * Defines the type of pop-ups that show up over the game screen.
 */
enum PopUpState {
	NONE,
	YOU_WIN,
	YOU_LOSE,
	NOT_A_WORD,
	WORD_TOO_SHORT,
}

export { GuessState, LetterState, GameResult, SpecialKey, PopUpState };