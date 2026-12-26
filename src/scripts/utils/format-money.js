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

/**
 * Formats an amount for charts. Small amounts keep their cents.
 * @param {number} cents - Integer amount in hundredths.
 * @param {string} currency - Currency code such as "EUR".
 * @returns {string} Text such as "1.235 €".
 */
export function formatRoundMoney(cents, currency) {
	if (Math.abs(cents) < CENTS_PER_UNIT * 10 && cents % CENTS_PER_UNIT !== 0) {
		return formatMoney(cents, currency);
	}
	const units = Math.round(cents / CENTS_PER_UNIT) * CENTS_PER_UNIT;
	return formatMoney(units, currency).replace(/,00(?=\D|$)/, "");
}
