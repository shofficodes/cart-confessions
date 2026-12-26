const DAY = 86400000;
const START = Date.UTC(2019, 0, 1);
const DAY_COUNT = 2500;
const ORDER_COUNT = 300;
const DEPARTMENTS = ["Kitchen", "Electronics", "Toy", "Misc.", null];

/**
 * Creates a random number generator that repeats its numbers for the same seed.
 * @param {number} seed - Integer from 1.
 * @returns {(limit: number) => number} Returns an integer below the limit.
 */
function createRandom(seed) {
	let state = seed;
	return (limit) => {
		state = (state * 48271) % 2147483647;
		return state % limit;
	};
}

/**
 * Creates one invented order item.
 * @param {(limit: number) => number} random - Random numbers.
 * @param {string} orderId - Order ID.
 * @param {number} orderedAt - Time of the order.
 * @returns {object} Normalized order item.
 */
function createItem(random, orderId, orderedAt) {
	const isCancelled = random(20) === 0;
	return {
		orderId,
		orderedAt,
		productName: `Artikel ${random(50)}`,
		asin: `B${random(50)}`,
		department: DEPARTMENTS[random(DEPARTMENTS.length)],
		quantity: isCancelled ? 0 : 1 + random(4),
		currency: "EUR",
		total: 1 + random(20000),
		isCancelled,
	};
}

/**
 * Creates one invented order, sometimes with a refund.
 * @param {(limit: number) => number} random - Random numbers.
 * @param {string} orderId - Order ID.
 * @returns {{items: object[], refunds: object[], net: number}} Records and their value in cents.
 */
function createOrder(random, orderId) {
	const orderedAt = START + random(DAY_COUNT) * DAY + random(DAY);
	const items = Array.from({ length: 1 + random(4) }, () => createItem(random, orderId, orderedAt));
	const delivered = items.filter(({ isCancelled }) => !isCancelled);
	const value = delivered.reduce((sum, { total }) => sum + total, 0);
	if (delivered.length === 0 || random(5) > 0) {
		return { items, refunds: [], net: value };
	}
	const amount = 1 + random(5000);
	const refundedAt = orderedAt + random(60) * DAY;
	const refund = { orderId, refundedAt, currency: "EUR", amount, isCompleted: true };
	return { items, refunds: [refund], net: value - amount };
}

/**
 * Creates a random order history. The expected total is calculated without the tested code.
 * @param {number} seed - Integer from 1.
 * @returns {{records: object, expectedNet: number}} Import result and net spending in cents.
 */
export function createRandomRecords(seed) {
	const random = createRandom(seed);
	const all = Array.from({ length: ORDER_COUNT }, (_, index) => createOrder(random, `${index}`));
	return {
		records: {
			orders: all.flatMap(({ items }) => items),
			refunds: all.flatMap(({ refunds }) => refunds),
			digitalRows: [],
		},
		expectedNet: all.reduce((sum, { net }) => sum + net, 0),
	};
}
