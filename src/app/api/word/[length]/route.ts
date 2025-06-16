import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from 'fs'

/**
 * API endpoint '/api/word/{wordLength}' that gets a random word of the specified length from the word files.
 * 
 * @param {NextRequest} request - The request object that holds the length information passed by the requester.
 * @returns {NextResponse}
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ length: string }> }) {
	// get the length from the request parameters
	const length = (await params).length;

	// read the word file file with the correct length
	const wordCsvString = await fs.readFile(process.cwd() + `\\res\\words-length-${length}.csv`, 'utf-8');

	// get a random word from the list read from the file
	const wordList: string[] = wordCsvString.split(',')
	const randomIndex = Math.floor(Math.random() * wordList.length);
	const randomWord = wordList[randomIndex];

	return new NextResponse(
		JSON.stringify({
			word: randomWord
		}),
		{
			status: 200,
			headers: { 'Content-Type': 'application/json' }
		}
	)
}