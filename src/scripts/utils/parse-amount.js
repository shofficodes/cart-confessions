const FRACTION_DIGITS = 2;
const GROUP_DIGITS = 3;
const AMOUNT_PATTERN = /^[+-]?\d[\d.,]*$|^[+-]?[.,]\d+$/;

/**
 * Finds the decimal separator of a number.
 * @param {string} text - Digits with separators.
 * @param {string} decimalMark - Separator to assume if the number itself is ambiguous.
 * @returns {number} Position of the decimal separator, or the text length.
 */
function getDecimalPosition(text, decimalMark) {
	const last = Math.max(text.lastIndexOf("."), text.lastIndexOf(","));
	if (last === -1) {
		return text.length;
	}
	const mark = text[last];
	const isRepeated = text.indexOf(mark) !== last;
	const hasOtherMark = text.includes(mark === "." ? "," : ".");
	const isGroup = text.length - last - 1 === GROUP_DIGITS && !hasOtherMark && mark !== decimalMark;
	return isRepeated || isGroup ? text.length : last;
}

/**
 * Converts an amount to hundredths, without floating point arithmetic on the value.
 * @param {string|null} value - Text such as "1,234.56", "1.234,56 €" or "'-9.99'".
 * @param {string} [decimalMark] - Decimal separator of the file, "." or ",".
 * @returns {number|null} Integer amount in cents, null if the text is no amount.
 */
export function parseAmount(value, decimalMark = ".") {
	const text = (value ?? "").replace(/['\s€$£]|[A-Z]{3}/g, "").replace("\u2212", "-");
	if (!AMOUNT_PATTERN.test(text)) {
		return null;
	}
	const position = getDecimalPosition(text, decimalMark);
	const whole = text.slice(0, position).replace(/\D/g, "");
	const fraction = text.slice(position + 1).padEnd(FRACTION_DIGITS + 1, "0");
	const cents = Number(whole + fraction.slice(0, FRACTION_DIGITS));
	const rounded = cents + (Number(fraction[FRACTION_DIGITS]) >= 5 ? 1 : 0);
	return text.startsWith("-") && rounded > 0 ? -rounded : rounded;
}

/**
 * Converts a quantity.
 * @param {string|null} value - Text such as "2" or "2.0".
 * @returns {number|null} Integer from 0, null if the text is no quantity.
 */
export function parseQuantity(value) {
	return /^\d{1,9}([.,]0+)?$/.test(value ?? "") ? Number.parseInt(value, 10) : null;
}
