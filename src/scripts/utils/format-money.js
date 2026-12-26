const CENTS_PER_UNIT = 100;

/**
 * Formats an amount in German notation.
 * @param {number} cents - Integer amount in hundredths.
 * @param {string} currency - Currency code such as "EUR".
 * @returns {string} Text such as "1.234,56 €".
 */
export function formatMoney(cents, currency) {
	const isKnown = /^[A-Z]{3}$/.test(currency);
	const options = isKnown ? { style: "currency", currency } : { minimumFractionDigits: 2 };
	const text = (cents / CENTS_PER_UNIT).toLocaleString("de-DE", options);
	return isKnown ? text : `${text} ${currency}`;
}
