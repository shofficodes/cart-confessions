import { parseAmount } from "./parse-amount.js";

const PAYMENT_ORIGIN = "https://buy.stripe.com";
const AMOUNT_INPUT = /^\d{1,6}([.,]\d{1,2})?\s*€?$/;

/**
 * Checks that a link leads to a payment page of Stripe.
 * @param {string} link - Configured link, may be empty.
 * @returns {boolean} False switches payments off.
 */
export function isSupportLink(link) {
	return link.startsWith(`${PAYMENT_ORIGIN}/`) && link.length > PAYMENT_ORIGIN.length + 1;
}

/**
 * Reads an amount that was typed in euros.
 * @param {string} text - Text such as "7,50".
 * @param {{min: number, max: number}} limits - Limits in cents.
 * @returns {number|null} Amount in cents, null if it is invalid or outside of the limits.
 */
export function parseSupportAmount(text, { min, max }) {
	const input = text.trim();
	const cents = AMOUNT_INPUT.test(input) ? parseAmount(input, ",") : null;
	return cents !== null && cents >= min && cents <= max ? cents : null;
}

/**
 * Adds the amount to the payment link. Nothing else is passed on.
 * @param {string} link - Payment link.
 * @param {number} cents - Amount in cents.
 * @returns {string} Address of the payment page in German.
 */
export function getSupportUrl(link, cents) {
	const url = new URL(link);
	url.search = new URLSearchParams({ prefilled_amount: cents, locale: "de" });
	return url.href;
}
