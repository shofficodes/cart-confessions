import { formatDateField } from "./format-date.js";
import { isFormulaLike } from "./table-types.js";

const BYTE_ORDER_MARK = "\uFEFF";
const DELIMITER = ";";
const LINE_END = "\r\n";
const CENTS_PER_UNIT = 100;
const DECIMAL_PLACES = 2;
const ROWS_PER_PART = 1000;

/**
 * Prepares a text. An apostrophe keeps spreadsheets from running it as formula.
 * @param {string} text - Untrusted text.
 * @returns {string} Text in quotes where needed.
 */
function formatText(text) {
	const safe = isFormulaLike(text) ? `'${text}` : text;
	return /[;"\r\n]|^\s|\s$/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** Converts values to the notation of a German spreadsheet. */
const FORMATS = {
	text: formatText,
	count: String,
	date: (time) => formatDateField(time).split("-").reverse().join("."),
	money: (cents) => (cents / CENTS_PER_UNIT).toFixed(DECIMAL_PLACES).replace(".", ","),
};

/**
 * Creates the content of a CSV file that German spreadsheets open without an import dialog. Text
 * starts with a byte order mark and uses semicolons and decimal commas.
 * @param {import("./table-types.js").Column[]} columns - Columns of type text, count, date, money.
 * @param {import("./table-types.js").Value[][]} rows - Values in the order of the columns.
 * @yields {string} Next part of the text.
 */
export function* renderCsv(columns, rows) {
	const formats = columns.map(({ type }) => FORMATS[type]);
	const renderRow = (row) => {
		const cells = row.map((value, index) => (value === null ? "" : formats[index](value)));
		return `${cells.join(DELIMITER)}${LINE_END}`;
	};
	yield `${BYTE_ORDER_MARK}${columns.map(({ title }) => formatText(title)).join(DELIMITER)}${LINE_END}`;
	for (let start = 0; start < rows.length; start += ROWS_PER_PART) {
		yield rows
			.slice(start, start + ROWS_PER_PART)
			.map(renderRow)
			.join("");
	}
}
