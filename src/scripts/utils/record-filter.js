import { AMOUNT_RANGE_ERROR, CUSTOM_RANGE, INVALID_AMOUNT_ERROR, RANGE_ERROR } from "../config.js";
import { parseAmount } from "./parse-amount.js";

/**
 * Reads an amount field.
 * @param {string} text - Typed amount, may be empty.
 * @param {number} fallback - Value of an empty field.
 * @returns {number|null} Amount in cents, null if the text is no amount.
 */
function getAmount(text, fallback) {
	return text.trim() === "" ? fallback : parseAmount(text, ",");
}

/**
 * Converts the values of the filter form.
 * @param {Record<string, string>} values - Values by field name.
 * @returns {import("../data/find-records.js").RecordFilter} Filter.
 */
export function getRecordFilter({ min, max, ...values }) {
	return { ...values, min: getAmount(min, -Infinity), max: getAmount(max, Infinity) };
}

/**
 * Checks the values of the filter form.
 * @param {Record<string, string>} values - Values by field name.
 * @returns {string} Message for the user, empty if all values are valid.
 */
export function getRecordFilterError(values) {
	const { period, from, to, min, max } = getRecordFilter(values);
	if (period === CUSTOM_RANGE && from && to && from > to) {
		return RANGE_ERROR;
	}
	if (min === null || max === null) {
		return INVALID_AMOUNT_ERROR;
	}
	return min > max ? AMOUNT_RANGE_ERROR : "";
}
