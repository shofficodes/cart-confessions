/**
 * @typedef {"text"|"date"|"month"|"money"|"count"|"percent"|"year"} ValueType
 * Kind of a value in an exported table. Dates are milliseconds since 1970, amounts are integers in
 * hundredths, shares are fractions of 1.
 */

/**
 * @typedef {object} Column
 * @property {string} title - Heading.
 * @property {ValueType} type - Kind of all values in the column.
 * @property {number} width - Width in characters.
 */

/**
 * @typedef {string|number|null} Value
 * Value of a cell, null for an empty cell.
 */

const FORMULA_START = /^\s*[=+\-@＝＋－＠]|^[\t\r\n]/;

/**
 * Checks whether a spreadsheet could read a text as formula. Only meant for imported texts, not for
 * numbers: "-5" as amount is harmless.
 * @param {string} text - Untrusted text.
 * @returns {boolean} True for texts such as "=1+1" or "@SUM(A1)".
 */
export function isFormulaLike(text) {
	return FORMULA_START.test(text);
}
