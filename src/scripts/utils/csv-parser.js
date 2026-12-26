const DELIMITERS = [",", ";", "\t", "|"];

/**
 * Finds the delimiter of a CSV file.
 * @param {string} text - Start of the file.
 * @returns {string} Most frequent delimiter outside of quotes in the first line.
 */
export function getDelimiter(text) {
	const [firstLine] = text.replace(/"[^"]*"?/g, "").split(/[\r\n]/);
	const counts = DELIMITERS.map((delimiter) => firstLine.split(delimiter).length);
	return DELIMITERS[counts.indexOf(Math.max(...counts))];
}

/** Incremental CSV parser. Accepts text in chunks of any size (RFC 4180, tolerant). */
export class CsvParser {
	#cells = [];
	#field = "";
	#isInQuotes = false;
	#hasJustClosed = false;
	#hasJustReturned = false;

	/**
	 * @param {string} delimiter - Single character between two cells.
	 * @param {(cells: string[]) => void} onRow - Receives every row that is not empty.
	 */
	constructor(delimiter, onRow) {
		this.onRow = onRow;
		this.delimiter = delimiter;
		this.special = new RegExp(`[\\${delimiter}"\\r\\n]`, "g");
	}

	/**
	 * Parses the next part of the file.
	 * @param {string} text - Next characters.
	 */
	push(text) {
		let position = 0;
		while (position < text.length) {
			position = this.#isInQuotes
				? this.#parseQuoted(text, position)
				: this.#parsePlain(text, position);
		}
	}

	/**
	 * Emits the last row.
	 * @returns {boolean} False if the file ends inside of quotes, so it is incomplete.
	 */
	finish() {
		if (this.#field !== "" || this.#cells.length > 0) {
			this.#endRow();
		}
		return !this.#isInQuotes;
	}

	/**
	 * Reads up to the next quote.
	 * @param {string} text - Current chunk.
	 * @param {number} start - Position inside of quotes.
	 * @returns {number} Next position.
	 */
	#parseQuoted(text, start) {
		const end = text.indexOf('"', start);
		if (end === -1) {
			this.#field += text.slice(start);
			return text.length;
		}
		this.#field += text.slice(start, end);
		this.#isInQuotes = false;
		this.#hasJustClosed = true;
		return end + 1;
	}

	/**
	 * Reads up to the next special character.
	 * @param {string} text - Current chunk.
	 * @param {number} start - Position outside of quotes.
	 * @returns {number} Next position.
	 */
	#parsePlain(text, start) {
		if (this.#isContinued(text[start])) {
			return start + 1;
		}
		this.special.lastIndex = start;
		const end = this.special.exec(text)?.index ?? text.length;
		this.#field += text.slice(start, end);
		if (end < text.length) {
			this.#parseSpecial(text[end]);
		}
		return end + 1;
	}

	/**
	 * Handles pairs that may be split between two chunks: escaped quotes and CRLF.
	 * @param {string} char - Next character.
	 * @returns {boolean} True if the character belongs to the one before.
	 */
	#isContinued(char) {
		const isEscapedQuote = this.#hasJustClosed && char === '"';
		const isLineFeed = this.#hasJustReturned && char === "\n";
		this.#hasJustClosed = false;
		this.#hasJustReturned = false;
		if (isEscapedQuote) {
			this.#field += char;
			this.#isInQuotes = true;
		}
		return isEscapedQuote || isLineFeed;
	}

	/**
	 * Handles a delimiter, a quote or a line break.
	 * @param {string} char - Special character.
	 */
	#parseSpecial(char) {
		if (char === this.delimiter) {
			this.#endCell();
		} else if (char !== '"') {
			this.#endRow();
			this.#hasJustReturned = char === "\r";
		} else if (this.#field === "") {
			this.#isInQuotes = true;
		} else {
			this.#field += char;
		}
	}

	/** Completes the current cell. */
	#endCell() {
		this.#cells.push(this.#field);
		this.#field = "";
	}

	/** Completes the current row and skips empty lines. */
	#endRow() {
		this.#endCell();
		const cells = this.#cells;
		this.#cells = [];
		if (cells.length > 1 || cells[0] !== "") {
			this.onRow(cells);
		}
	}
}
