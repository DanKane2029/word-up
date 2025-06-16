/**
 * This function determines if a letter in a guess should be colored green.
 * A green letter in a guess is equal to the letter in the same position in the correct word.
 * 
 * @param {number} index - The index of the letter within the guess word.
 * @param {string} letter - The letter the function is checking.
 * @param {string} correctWord - The correct word the function checks against.
 * @returns {boolean}
 */
function isGreen(index: number, letter: string, correctWord: string): boolean {
	const correctLetterAtIndex = correctWord.charAt(index);
	return letter === correctLetterAtIndex;
}

/**
 * This function determines if a letters in a guess should be colored yellow.
 * A letter should be colored yellow if it's in the word but not in the correct position.
 * If all the letters the same of letter checked are already green the letter should not be yellow. 
 * 
 * @param {number} index - The index of the letter within the guess word.
 * @param {string} guess  - The letter the function is checking.
 * @param {string} correctWord  - The correct word the function checks against.
 * @returns {boolean}
 */
function isYellow(index: number, guess: string, correctWord: string): boolean {
	const curLetter = guess.charAt(index);

	const matchingIndices = [];
	let curIndex = correctWord.indexOf(curLetter);
	while (curIndex !== -1) {
		matchingIndices.push(curIndex);
		curIndex = correctWord.indexOf(curLetter, curIndex + 1);
	}

	const letterLeftToBeYellow: boolean = (matchingIndices.every((matchIndex: number) => isGreen(matchIndex, curLetter, correctWord)));

	return matchingIndices.length > 0 && letterLeftToBeYellow;
}

export { isGreen, isYellow };