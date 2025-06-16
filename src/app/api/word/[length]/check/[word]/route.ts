import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from 'fs'

/**
 * API endpoint '/api/word/{wordLength}/check/{word}' that checks if the word submitted is in the apps word list.
 * 
 * @param {NextRequest} request - The request object that holds the word length number and word string passed by the requestor. 
 * @returns {NextResponse}
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ length: string, word: string }> }) {
	// get the length and word string from the request parameters 
	const word = (await params).word;
	const length = (await params).length;

	// read the word file file with the correct length
	const wordCsvString = await fs.readFile(process.cwd() + `\\res\\words-length-${length}.csv`, 'utf-8');
	const wordList: string[] = wordCsvString.split(',')

	// check if the passed word is in the word list
	const isWordInList = wordList.includes(word);

	return new NextResponse(
		JSON.stringify({
			isWord: isWordInList
		}),
		{
			status: 200,
			headers: { 'Content-Type': 'application/json' }
		}
	)
}