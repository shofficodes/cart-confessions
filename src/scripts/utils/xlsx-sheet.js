import { isFormulaLike } from "./table-types.js";
import { STYLE_IDS } from "./xlsx-styles.js";

const NAMESPACE = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const FIRST_LETTER = 65;
const CENTS_PER_UNIT = 100;
const DAY = 86400000;
const EXCEL_START = Date.UTC(1899, 11, 30);
const ROWS_PER_PART = 500;
const MAX_ROWS = 1048576;
const HEADING_SIZE = ' ht="21" customHeight="1"';
const TEXT_TYPES = ["text", "date", "month", "year"];

/**
 * @typedef {object} Sheet
 * @property {string} name - Name of the sheet, at most 31 characters.
 * @property {import("./table-types.js").Column[]} columns - Columns, at most 26.
 * @property {(import("./table-types.js").Value|{value: import("./table-types.js").Value,
 * type: string, style: string})[][]} rows - Values. An object overrides the type of the column.
 * @property {boolean} [isPlain] - True for a sheet without heading row and filter.
 */

/**
 * Converts a local date to the day number of Excel.
 * @param {number} time - Milliseconds since 1970.
 * @returns {number} Days since 30 December 1899.
 */
export function getDayNumber(time) {
	const date = new Date(time);
	const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
	return (day - EXCEL_START) / DAY;
}

/** Converts values to the numbers that Excel stores. */
const NUMBERS = {
	date: getDayNumber,
	month: getDayNumber,
	money: (cents) => cents / CENTS_PER_UNIT,
	count: (count) => count,
	percent: (share) => share,
	year: (year) => year,
};

/**
 * Renders a cell. Texts are never written as formula.
 * @param {{value: string|number|null, type: string, style?: string}} cell - Cell.
 * @param {string} position - Position such as "B2".
 * @param {import("./xlsx-strings.js").SharedStrings} strings - Texts of the workbook.
 * @returns {string} XML, empty for an empty cell.
 */
function renderCell({ value, type, style = type }, position, strings) {
	if (value === null || value === "") {
		return "";
	}
	if (type !== "text") {
		return `<c r="${position}" s="${STYLE_IDS[style]}"><v>${NUMBERS[type](value)}</v></c>`;
	}
	const textStyle = isFormulaLike(value) ? "formulaLike" : style;
	return `<c r="${position}" s="${STYLE_IDS[textStyle]}" t="s"><v>${strings.getPosition(value)}</v></c>`;
}

/**
 * Returns the letter of a column.
 * @param {number} index - Position from 0 to 25.
 * @returns {string} Letter.
 */
function getLetter(index) {
	return String.fromCharCode(FIRST_LETTER + index);
}

/**
 * Renders the rows in parts so that large sheets do not block the browser.
 * @param {Sheet} sheet - Sheet.
 * @param {object[][]} rows - All rows including the heading.
 * @param {import("./xlsx-strings.js").SharedStrings} strings - Texts of the workbook.
 * @yields {string} XML of up to 500 rows.
 */
function* renderRows({ columns, isPlain }, rows, strings) {
	const firstRow = isPlain ? "" : HEADING_SIZE;
	const renderRow = (row, number) => {
		const cells = row.map((entry, index) => {
			const cell = entry?.type ? entry : { value: entry, type: columns[index].type };
			return renderCell(cell, `${getLetter(index)}${number}`, strings);
		});
		return `<row r="${number}"${number === 1 ? firstRow : ""}>${cells.join("")}</row>`;
	};
	for (let start = 0; start < rows.length; start += ROWS_PER_PART) {
		const part = rows.slice(start, start + ROWS_PER_PART);
		yield part.map((row, index) => renderRow(row, start + index + 1)).join("");
	}
}

/**
 * Renders the settings in front of the rows.
 * @param {Sheet} sheet - Sheet.
 * @param {boolean} isFirst - True for the sheet that is shown after opening the file.
 * @returns {string} XML with print layout, frozen heading and column widths.
 */
function renderStart({ columns, isPlain }, isFirst) {
	const pane = '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>';
	const widths = columns.map(
		({ width }, index) =>
			`<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`,
	);
	return [
		`<worksheet xmlns="${NAMESPACE}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>`,
		`<sheetViews><sheetView${isFirst ? ' tabSelected="1"' : ""} workbookViewId="0"`,
		isPlain ? ' showGridLines="0"/>' : `>${pane}</sheetView>`,
		`</sheetViews><cols>${widths.join("")}</cols><sheetData>`,
	].join("");
}

/**
 * Renders the settings behind the rows.
 * @param {Sheet} sheet - Sheet.
 * @returns {string} XML with filter and print layout.
 */
function renderEnd({ columns, rows, isPlain }) {
	const range = `A1:${getLetter(columns.length - 1)}${rows.length + 1}`;
	const filter = isPlain ? "" : `<autoFilter ref="${range}"/>`;
	const margins = 'left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"';
	const setup = '<pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/>';
	return `</sheetData>${filter}<pageMargins ${margins}/>${setup}</worksheet>`;
}

/**
 * Renders a sheet.
 * @param {Sheet} sheet - Sheet.
 * @param {import("./xlsx-strings.js").SharedStrings} strings - Texts of the workbook.
 * @param {boolean} isFirst - True for the sheet that is shown after opening the file.
 * @yields {string} Next part of the XML.
 */
export function* renderSheet(sheet, strings, isFirst) {
	const heading = sheet.columns.map(({ title, type }) => ({
		...{ value: title, type: "text" },
		style: TEXT_TYPES.includes(type) ? "header" : "numberHeader",
	}));
	const rows = sheet.isPlain ? sheet.rows : [heading, ...sheet.rows];
	if (rows.length > MAX_ROWS) {
		throw new RangeError("Too many rows for a sheet");
	}
	yield renderStart(sheet, isFirst);
	yield* renderRows(sheet, rows, strings);
	yield renderEnd(sheet);
}
