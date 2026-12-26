import assert from "node:assert/strict";
import { test } from "node:test";

import { CsvParser, getDelimiter } from "../scripts/utils/csv-parser.js";

/**
 * Parses text in chunks of a given size.
 * @param {string} text - CSV text.
 * @param {number} [chunkSize] - Characters per chunk.
 * @returns {{rows: string[][], isComplete: boolean}} Parsed rows.
 */
function parse(text, chunkSize = text.length) {
	const rows = [];
	const parser = new CsvParser(getDelimiter(text), (cells) => rows.push(cells));
	for (let index = 0; index < text.length; index += chunkSize) {
		parser.push(text.slice(index, index + chunkSize));
	}
	return { isComplete: parser.finish(), rows };
}

test("reads quotes, delimiters and line breaks inside of cells", () => {
	const { rows } = parse('a,b\n"x, ""y""","line 1\nline 2"\n');
	assert.deepEqual(rows, [
		["a", "b"],
		['x, "y"', "line 1\nline 2"],
	]);
});

test("gives the same result for every chunk size", () => {
	const text = 'a;b;c\r\n"1;""2""";"x\r\ny";\r\n\r\n;"";"ä 🎁"\r\nlast;row;x';
	const expected = parse(text);
	assert.equal(expected.rows.length, 4);
	for (let size = 1; size < text.length; size += 1) {
		assert.deepEqual(parse(text, size), expected, `chunk size ${size}`);
	}
});

test("accepts all line endings and a missing last line break", () => {
	for (const lineBreak of ["\n", "\r\n", "\r"]) {
		assert.deepEqual(parse(`a,b${lineBreak}1,2`).rows, [
			["a", "b"],
			["1", "2"],
		]);
	}
});

test("reports a file that ends inside of quotes", () => {
	assert.equal(parse('a,b\n1,"cut off').isComplete, false);
	assert.equal(parse("a,b\n1,2").isComplete, true);
});

test("detects the delimiter outside of quotes", () => {
	assert.equal(getDelimiter('"a,b,c";d;e\n1,2,3,4,5'), ";");
	assert.equal(getDelimiter("a\tb"), "\t");
	assert.equal(getDelimiter("a"), ",");
});
