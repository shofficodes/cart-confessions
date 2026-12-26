import { getShares, getSum } from "../utils/amounts.js";
import { getGroups } from "../utils/group-by.js";
import { getPauseHandler } from "../utils/pause.js";
import { getCategory } from "./categorize.js";
import { DIGITAL_CATEGORY, UNKNOWN_CATEGORY } from "./category-rules.js";

/**
 * @typedef {object} Purchase
 * @property {string} orderId - Amazon order ID.
 * @property {number} orderedAt - Milliseconds since 1970.
 * @property {string} productName - Product name, empty for refunds without order.
 * @property {string|null} asin - Amazon product number.
 * @property {number} quantity - Number of pieces, 0 if the item was cancelled.
 * @property {string} currency - Currency code.
 * @property {string} category - German category name.
 * @property {boolean} isEstimated - True if the category is based on keywords.
 * @property {boolean} isCancelled - True if the item was never delivered or charged.
 * @property {boolean} isDigital - True for digital orders.
 * @property {boolean} isRefundOnly - True for refunds whose order is not part of the export.
 * @property {number} ordered - Original value in cents.
 * @property {number} refunded - Refunds in cents.
 * @property {number} net - Actual cost in cents: ordered minus cancelled minus refunded.
 */

const RECORDS_PER_STEP = 500;

const DEFAULTS = {
	productName: "",
	asin: null,
	quantity: 0,
	category: UNKNOWN_CATEGORY,
	isEstimated: false,
	isCancelled: false,
	isDigital: false,
	isRefundOnly: false,
	ordered: 0,
	refunded: 0,
};

/**
 * Creates a purchase from the fields that all sources share.
 * @param {object} record - Normalized record.
 * @param {number} ordered - Original value in cents.
 * @param {boolean} isCancelled - True if the item was never delivered or charged.
 * @returns {Purchase} Purchase without category and refunds.
 */
function getPurchase(record, ordered, isCancelled) {
	const { orderId, orderedAt, productName, asin, currency, quantity } = record;
	return {
		...DEFAULTS,
		...{ orderId, orderedAt, productName, asin, currency, ordered, isCancelled },
		quantity: isCancelled ? 0 : (quantity ?? 1),
		net: isCancelled ? 0 : ordered,
	};
}

/**
 * Converts an order item. Items without pieces and price were replaced or never sent.
 * @param {object} item - Normalized order item.
 * @returns {Purchase} Purchase without refunds.
 */
function getPhysicalPurchase(item) {
	const isCancelled = item.isCancelled || (item.quantity === 0 && item.total === 0);
	return { ...getPurchase(item, item.total, isCancelled), ...getCategory(item) };
}

/**
 * Converts the rows of one digital item. Amazon lists price and tax in separate rows.
 * @param {object[]} rows - Normalized rows with the same item ID.
 * @returns {Purchase} Purchase without refunds.
 */
function getDigitalPurchase(rows) {
	const purchase = getPurchase(rows[0], getSum(rows, "amount"), rows[0].isCancelled);
	return { ...purchase, category: DIGITAL_CATEGORY, isDigital: true };
}

/**
 * Creates a record for a refund whose order is missing, so that no money gets lost.
 * @param {object} refund - Normalized refund.
 * @returns {Purchase} Negative purchase at the time of the refund.
 */
function getRefundPurchase({ orderId, refundedAt, currency, amount }) {
	return {
		...DEFAULTS,
		...{ orderId, orderedAt: refundedAt, currency },
		isRefundOnly: true,
		refunded: amount,
		net: -amount,
	};
}

/**
 * Subtracts a refund from the items of its order. An item with exactly this value gets the whole
 * refund, otherwise it is split by value.
 * @param {Purchase[]} items - Items of the order that were not cancelled.
 * @param {number} amount - Refund in cents.
 */
function updateRefundedItems(items, amount) {
	const match = items.find(({ net, refunded }) => refunded === 0 && net === amount);
	const targets = match ? [match] : items;
	const weights = targets.map(({ ordered }) => ordered);
	getShares(amount, weights).forEach((share, index) => {
		targets[index].refunded += share;
		targets[index].net -= share;
	});
}

/**
 * Adds a completed refund to its order.
 * @param {Purchase[]} purchases - All purchases, may be extended.
 * @param {Map<string, Purchase[]>} orders - Purchases per order and currency.
 * @param {object} refund - Normalized refund.
 */
function addRefund(purchases, orders, refund) {
	const items = orders.get(`${refund.orderId} ${refund.currency}`);
	if (!items) {
		purchases.push(getRefundPurchase(refund));
		return;
	}
	const delivered = items.filter(({ isCancelled }) => !isCancelled);
	if (delivered.length > 0) {
		updateRefundedItems(delivered, refund.amount);
	}
}

/**
 * Converts records in small groups.
 * @param {object[]} records - Records.
 * @param {(record: object) => Purchase} convert - Converts a record.
 * @yields {void} After every group.
 * @returns {Purchase[]} Converted records.
 */
function* convertRecords(records, convert) {
	const purchases = [];
	for (const record of records) {
		purchases.push(convert(record));
		if (purchases.length % RECORDS_PER_STEP === 0) {
			yield;
		}
	}
	return purchases;
}

/**
 * Combines orders, digital orders and refunds. A refund counts at the time of its order, so every
 * period shows what its purchases actually cost. Refunds for cancelled orders are ignored, because
 * cancelled items do not count in the first place.
 * @param {{orders: object[], digitalRows: object[], refunds: object[]}} records - Import result.
 * @yields {void} After every step, so that the caller can pause.
 * @returns {Purchase[]} Purchases in chronological order.
 */
function* createPurchases({ orders, digitalRows, refunds }) {
	const digitalItems = getGroups(digitalRows, ({ itemId, orderId }) => itemId ?? orderId);
	const purchases = [
		...(yield* convertRecords(orders, getPhysicalPurchase)),
		...(yield* convertRecords([...digitalItems.values()], getDigitalPurchase)),
	];
	yield;
	const byOrder = getGroups(purchases, ({ orderId, currency }) => `${orderId} ${currency}`);
	refunds
		.filter(({ isCompleted }) => isCompleted)
		.forEach((refund) => addRefund(purchases, byOrder, refund));
	yield;
	return purchases.sort((a, b) => a.orderedAt - b.orderedAt);
}

/**
 * Combines the imported records without a pause.
 * @param {object} records - Import result.
 * @returns {Purchase[]} Purchases in chronological order.
 */
export function getPurchases(records) {
	const steps = createPurchases(records);
	let step = steps.next();
	while (!step.done) {
		step = steps.next();
	}
	return step.value;
}

/**
 * Combines the imported records and lets the browser respond in between.
 * @param {object} records - Import result.
 * @param {AbortSignal} signal - Stops the calculation.
 * @returns {Promise<Purchase[]>} Purchases in chronological order.
 */
export async function loadPurchases(records, signal) {
	const steps = createPurchases(records);
	const pause = getPauseHandler();
	let step = steps.next();
	while (!step.done) {
		await pause();
		signal.throwIfAborted();
		step = steps.next();
	}
	return step.value;
}
