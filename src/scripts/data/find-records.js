import { getSum } from "../utils/amounts.js";
import { getCached } from "../utils/cache.js";
import { getGroups } from "../utils/group-by.js";
import { getFilterRange } from "./select-purchases.js";

/**
 * @typedef {object} RecordFilter
 * @property {string} query - Words that must all occur.
 * @property {string} period - ALL_YEARS, a year or CUSTOM_RANGE.
 * @property {string} from - First day of a custom range or empty.
 * @property {string} to - Last day of a custom range or empty.
 * @property {string} currency - Currency code.
 * @property {number} min - Smallest value in cents.
 * @property {number} max - Largest value in cents.
 * @property {string} category - Category name, empty for all.
 * @property {string} sort - Key of COMPARE.
 */

/**
 * @typedef {object} PurchaseRecord
 * @property {number} orderedAt - Milliseconds since 1970.
 * @property {object[]} items - Items of an order, or a single item.
 */

/** Shorter words like "100" would match many order IDs by chance. */
const MIN_ID_LENGTH = 7;

const COMPARE = {
	newest: (a, b) => b.orderedAt - a.orderedAt,
	oldest: (a, b) => a.orderedAt - b.orderedAt,
	highest: (a, b) => b.value - a.value,
	lowest: (a, b) => a.value - b.value,
};

/**
 * Decides whether a purchase is part of the lists.
 * @param {object} purchase - Purchase.
 * @returns {boolean} False for cancelled items and refunds without an order.
 */
function isListed({ isCancelled, isRefundOnly }) {
	return !isCancelled && !isRefundOnly;
}

const RECORD_GETTERS = {
	orders: getCached((purchases) => {
		const items = purchases.filter(isListed);
		const groups = getGroups(items, ({ orderId, currency }) => `${orderId} ${currency}`);
		return [...groups.values()].map((group) => ({ orderedAt: group[0].orderedAt, items: group }));
	}),
	items: getCached((purchases) =>
		purchases.filter(isListed).map((item) => ({ orderedAt: item.orderedAt, items: [item] })),
	),
};

/**
 * Splits the search text.
 * @param {string} query - Text of the search field.
 * @returns {string[]} Different words in lower case.
 */
function getWords(query) {
	return [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))];
}

/**
 * Finds the search words in an item.
 * @param {object} item - Purchase.
 * @param {string[]} words - Words in lower case.
 * @returns {string[]} Words that its name, category or, from MIN_ID_LENGTH, order ID contains.
 */
function getFoundWords({ productName, category, orderId }, words) {
	const text = `${productName} ${category}`.toLowerCase();
	const id = orderId.toLowerCase();
	return words.filter(
		(word) => text.includes(word) || (word.length >= MIN_ID_LENGTH && id.includes(word)),
	);
}

/**
 * Finds the item that names a record: the one with the most search words, then the most expensive.
 * @param {object[]} items - Items of the record.
 * @param {string[]} words - Words that must all occur in the record.
 * @returns {object|null} Item, null if a word is missing.
 */
function getMatch(items, words) {
	const found = items.map((item) => ({ item, words: getFoundWords(item, words) }));
	if (new Set(found.flatMap((entry) => entry.words)).size < words.length) {
		return null;
	}
	const isBetter = (a, b) =>
		a.words.length - b.words.length || a.item.net - b.item.net || a.item.ordered - b.item.ordered;
	return found.reduce((best, entry) => (isBetter(entry, best) > 0 ? entry : best)).item;
}

/**
 * Applies category and search to a record and calculates its value.
 * @param {PurchaseRecord} record - Order or item.
 * @param {string} category - Category name, empty for all.
 * @param {string[]} words - Search words in lower case.
 * @returns {object|null} Record with "value" and "match", null if it does not fit.
 */
function getMatchingRecord({ orderedAt, items }, category, words) {
	const hasCategory = category === "" || items.some((item) => item.category === category);
	const match = hasCategory ? getMatch(items, words) : null;
	return match && { orderedAt, items, match, value: getSum(items, "net") };
}

/**
 * Searches orders or items.
 * @param {object[]} purchases - All purchases in chronological order.
 * @param {"orders"|"items"} kind - What a record stands for.
 * @param {RecordFilter} filter - Filter of the list.
 * @returns {{orderedAt: number, items: object[], match: object, value: number}[]} Sorted records.
 */
export function findRecords(purchases, kind, filter) {
	const { from, to } = getFilterRange(filter);
	const { currency, min, max, category, sort } = filter;
	const words = getWords(filter.query);
	return RECORD_GETTERS[kind](purchases)
		.filter(({ orderedAt }) => orderedAt >= from && orderedAt <= to)
		.filter(({ items }) => items[0].currency === currency)
		.map((record) => getMatchingRecord(record, category, words))
		.filter((record) => record && record.value >= min && record.value <= max)
		.sort(COMPARE[sort]);
}

/**
 * Lists the categories for the filter.
 * @param {object[]} purchases - All purchases.
 * @returns {string[]} Names in alphabetical order.
 */
export function getCategoryNames(purchases) {
	const names = purchases.filter(isListed).map((item) => item.category);
	return [...new Set(names)].sort((a, b) => a.localeCompare(b, "de"));
}
