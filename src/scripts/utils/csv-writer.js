import { formatDateField } from "./format-date.js";
import { isFormulaLike } from "./table-types.js";

const BYTE_ORDER_MARK = "\uFEFF";
const DELIMITER = ";";
const LINE_END = "\r\n";
const CENTS_PER_UNIT = 100;
const DECIMAL_PLACES = 2;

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
 * Creates the content of a CSV file that German spreadsheets open without an import dialog.
 * @param {import("./table-types.js").Column[]} columns - Columns of type text, count, date, money.
 * @param {import("./table-types.js").Value[][]} rows - Values in the order of the columns.
 * @returns {string} Text with byte order mark, semicolons and decimal commas.
 */
export function getCsv(columns, rows) {
	const formats = columns.map(({ type }) => FORMATS[type]);
	const lines = rows.map((row) =>
		row.map((value, index) => (value === null ? "" : formats[index](value))).join(DELIMITER),
	);
	const header = columns.map(({ title }) => formatText(title)).join(DELIMITER);
	return `${BYTE_ORDER_MARK}${[header, ...lines, ""].join(LINE_END)}`;
}
