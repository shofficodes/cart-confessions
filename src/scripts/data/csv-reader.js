import { CsvParser, getDelimiter } from "../utils/csv-parser.js";
import { ImportError } from "../utils/import-error.js";

const ENCODINGS = ["utf-8", "windows-1252"];
const HEADER_ENCODING = "windows-1252";
const BYTE_ORDER_MARK = /^ï»¿/;
const MAX_HEADER_LENGTH = 65536;
const MAX_BLOCKING_MS = 24;

/** Signals that the file is not encoded as assumed. */
class EncodingError extends Error {}

/**
 * Creates a function that lets the browser handle clicks and repaint from time to time.
 * @returns {() => Promise<void>} Pauses if the last pause is too long ago.
 */
function getPauseHandler() {
	let pausedAt = performance.now();
	return async () => {
		if (performance.now() - pausedAt > MAX_BLOCKING_MS) {
			await new Promise((resolve) => {
				setTimeout(resolve);
			});
			pausedAt = performance.now();
		}
	};
}

/**
 * Reads the next part. Browsers report damaged compressed data as TypeError.
 * @param {ReadableStreamDefaultReader<Uint8Array>} reader - Open reader.
 * @param {(size: number) => void} onBytes - Receives the size of the part.
 * @returns {Promise<Uint8Array|undefined>} Next part, undefined at the end.
 */
async function loadPart(reader, onBytes) {
	try {
		const { value } = await reader.read();
		onBytes(value?.byteLength ?? 0);
		return value;
	} catch (error) {
		throw error instanceof TypeError ? new ImportError("damagedZip") : error;
	}
}

/**
 * Decodes bytes and turns decoding failures into an EncodingError.
 * @param {TextDecoder} decoder - Strict decoder.
 * @param {Uint8Array} [bytes] - Next bytes, none at the end of the file.
 * @returns {string} Text.
 */
function parseText(decoder, bytes) {
	try {
		return decoder.decode(bytes, { stream: bytes !== undefined });
	} catch {
		throw new EncodingError();
	}
}

/**
 * Reads a stream as text and pauses regularly.
 * @param {ReadableStream<Uint8Array>} stream - File content.
 * @param {string} encoding - Name of the encoding.
 * @param {(size: number) => void} onBytes - Receives the size of every part.
 * @yields {string} Next part of the text.
 */
async function* loadText(stream, encoding, onBytes) {
	const reader = stream.getReader();
	const decoder = new TextDecoder(encoding, { fatal: true });
	const pause = getPauseHandler();
	try {
		for (let part = await loadPart(reader, onBytes); part; part = await loadPart(reader, onBytes)) {
			yield parseText(decoder, part);
			await pause();
		}
		yield parseText(decoder);
	} finally {
		reader.cancel().catch(() => {});
	}
}

/**
 * Collects text until the first line is complete.
 * @param {AsyncGenerator<string>} parts - Text parts. The remaining parts stay unread.
 * @returns {Promise<string>} Start of the file, including the first line.
 */
async function loadFirstLine(parts) {
	let text = "";
	while (!/[\r\n]/.test(text) && text.length < MAX_HEADER_LENGTH) {
		const { value, done } = await parts.next();
		if (done) {
			break;
		}
		text += value;
	}
	return text;
}

/**
 * Creates a parser that skips the header.
 * @param {string} delimiter - Character between two cells.
 * @param {(cells: string[], delimiter: string) => void} onRow - Receives every row but the first.
 * @returns {CsvParser} Parser.
 */
function getBodyParser(delimiter, onRow) {
	let isHeader = true;
	return new CsvParser(delimiter, (cells) => {
		if (!isHeader) {
			onRow(cells, delimiter);
		}
		isHeader = false;
	});
}

/**
 * Parses text parts as CSV. The delimiter is detected from the first line.
 * @param {AsyncGenerator<string>} parts - Text parts.
 * @param {(cells: string[], delimiter: string) => void} onRow - Receives every row but the first.
 */
async function parseParts(parts, onRow) {
	const start = await loadFirstLine(parts);
	const parser = getBodyParser(getDelimiter(start), onRow);
	parser.push(start);
	for await (const part of parts) {
		parser.push(part);
	}
	if (!parser.finish()) {
		throw new ImportError("damagedCsv");
	}
}

/**
 * Reads a CSV file with the first encoding that fits.
 * @param {() => Promise<ReadableStream<Uint8Array>>} openStream - Opens the file from the start.
 * @param {() => (cells: string[], delimiter: string) => void} getRowHandler - Creates a fresh
 * row handler. It is called again if the file has to be read a second time.
 * @param {(size: number) => void} onBytes - Receives the size of every part.
 */
export async function loadCsv(openStream, getRowHandler, onBytes) {
	for (const encoding of ENCODINGS) {
		try {
			await parseParts(loadText(await openStream(), encoding, onBytes), getRowHandler());
			return;
		} catch (error) {
			if (!(error instanceof EncodingError)) {
				throw error;
			}
		}
	}
}

/**
 * Reads only the first row of a CSV file.
 * @param {() => Promise<ReadableStream<Uint8Array>>} openStream - Opens the file.
 * @returns {Promise<string[]>} Column names, empty if the file has none.
 */
export async function loadCsvHeader(openStream) {
	const parts = loadText(await openStream(), HEADER_ENCODING, () => {});
	const text = (await loadFirstLine(parts)).replace(BYTE_ORDER_MARK, "");
	await parts.return();
	const rows = [];
	const parser = new CsvParser(getDelimiter(text), (cells) => rows.push(cells));
	parser.push(text);
	parser.finish();
	return rows[0] ?? [];
}
