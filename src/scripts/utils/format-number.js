const PERCENT = 100;

/**
 * Formats a number with at most one decimal place.
 * @param {number} value - Number.
 * @returns {string} Text such as "1.234,5".
 */
export function formatDecimal(value) {
	return value.toLocaleString("de-DE", { maximumFractionDigits: 1 });
}

/**
 * Formats a share.
 * @param {number} ratio - Share, 1 is the whole.
 * @returns {string} Text such as "28,6 %".
 */
export function formatPercent(ratio) {
	const options = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
	return `${(ratio * PERCENT).toLocaleString("de-DE", options)} %`;
}

/**
 * Formats a number with its noun.
 * @param {number} count - Number.
 * @param {string} singular - Noun for one.
 * @param {string} plural - Noun for all other numbers.
 * @returns {string} Text such as "1.400 Artikel".
 */
export function formatCount(count, singular, plural) {
	return `${count.toLocaleString("de-DE")} ${count === 1 ? singular : plural}`;
}
