import assert from "node:assert/strict";
import { test } from "node:test";

import { getPurchases } from "../scripts/data/build-purchases.js";
import {
	getCategories,
	getCurrencies,
	getFilteredPurchases,
	getOrderTimes,
	getPeriods,
	getRankings,
	getTotals,
	getWeekdays,
	getYears,
} from "../scripts/data/calculate-spending.js";
import { getSum } from "../scripts/utils/amounts.js";
import { getYearRange } from "../scripts/utils/periods.js";
import { createRandomRecords } from "./helpers/create-records.js";

process.env.TZ = "Europe/Berlin";

const INTERVALS = ["weeks", "months", "quarters", "years"];
const DEFAULT_ORDER = {
	orderId: "1",
	orderedAt: Date.UTC(2025, 2, 1, 12),
	productName: "Beispielartikel",
	asin: "B000000001",
	department: "Kitchen",
	quantity: 1,
	currency: "EUR",
	unitPrice: 840,
	unitTax: 160,
	shipping: 0,
	discount: 0,
	total: 1000,
	isCancelled: false,
};
const DEFAULT_REFUND = {
	orderId: "1",
	refundedAt: Date.UTC(2025, 3, 1),
	currency: "EUR",
	amount: 1000,
	isCompleted: true,
};
const DEFAULT_DIGITAL_ROW = {
	orderId: "D1",
	itemId: "I1",
	orderedAt: Date.UTC(2025, 2, 1, 12),
	productName: "Beispielfilm",
	asin: "B000000009",
	quantity: 1,
	currency: "EUR",
	amount: 419,
	isCancelled: false,
};

/**
 * Builds purchases from invented records.
 * @param {object[]} orders - Values that differ from the default order item.
 * @param {object[]} [refunds] - Values that differ from the default refund.
 * @param {object[]} [digitalRows] - Values that differ from the default digital row.
 * @returns {object[]} Purchases.
 */
function build(orders, refunds = [], digitalRows = []) {
	return getPurchases({
		orders: orders.map((order) => ({ ...DEFAULT_ORDER, ...order })),
		refunds: refunds.map((refund) => ({ ...DEFAULT_REFUND, ...refund })),
		digitalRows: digitalRows.map((row) => ({ ...DEFAULT_DIGITAL_ROW, ...row })),
	});
}

/**
 * Compares selected totals.
 * @param {object[]} purchases - Purchases.
 * @param {object} expected - Expected values.
 */
function assertTotals(purchases, expected) {
	const totals = getTotals(purchases);
	const actual = Object.fromEntries(Object.keys(expected).map((key) => [key, totals[key]]));
	assert.deepEqual(actual, expected);
}

test("counts one order with one item", () => {
	assertTotals(build([{}]), { net: 1000, orderCount: 1, itemCount: 1, averageOrder: 1000 });
});

test("counts an order with several items once", () => {
	const purchases = build([{}, { total: 500, quantity: 3 }, { orderId: "2", total: 2500 }]);
	assertTotals(purchases, {
		net: 4000,
		orderCount: 2,
		itemCount: 5,
		averageOrder: 2000,
		medianOrder: 2000,
	});
});

test("uses Amazon's total without adding quantity, shipping or discount again", () => {
	const purchases = build([{ quantity: 3, shipping: 399, discount: -200, total: 3199 }]);
	assertTotals(purchases, { net: 3199, itemCount: 3 });
	assert.equal(getRankings(purchases, 5).expensive[0].highestPrice, 1066);
});

test("subtracts cancelled items once, even if a value or refund is listed", () => {
	const items = [{ isCancelled: true, quantity: 0 }, { orderId: "2" }];
	assertTotals(build(items, [{}]), {
		ordered: 2000,
		cancelled: 1000,
		refunded: 0,
		net: 1000,
		orderCount: 1,
	});
});

test("keeps the other items of a partly cancelled order", () => {
	const purchases = build([{ isCancelled: true, quantity: 0 }, { total: 700 }]);
	assertTotals(purchases, { net: 700, orderCount: 1, itemCount: 1 });
});

test("ignores replaced items without pieces and price", () => {
	assertTotals(build([{ quantity: 0, total: 0 }]), { net: 0, orderCount: 0, itemCount: 0 });
});

test("subtracts full, partial and multiple refunds", () => {
	assertTotals(build([{}], [{}]), { refunded: 1000, net: 0, orderCount: 1 });
	assertTotals(build([{}], [{ amount: 250 }]), { refunded: 250, net: 750 });
	assertTotals(build([{}], [{ amount: 250 }, { amount: 100 }]), { refunded: 350, net: 650 });
	assertTotals(build([{}], [{ amount: 1200 }]), { refunded: 1200, net: -200 });
});

test("assigns a refund to the item with the same value", () => {
	const purchases = build([{ total: 3000 }, { total: 700 }, { total: 700 }], [{ amount: 700 }]);
	assert.deepEqual(
		purchases.map(({ net }) => net),
		[3000, 0, 700],
	);
});

test("splits other refunds by value without losing a cent", () => {
	const purchases = build([{ total: 100 }, { total: 100 }, { total: 100 }], [{ amount: 100 }, {}]);
	assertTotals(purchases, { refunded: 1100, net: -800 });
	const split = build([{ total: 334 }, { total: 333 }, { total: 333 }], [{ amount: 101 }]);
	assert.equal(getSum(split, "refunded"), 101);
	assert.ok(split.every(({ refunded }) => refunded >= 33 && refunded <= 34));
});

test("counts a refund at the time of its order", () => {
	const purchases = build(
		[{ orderedAt: Date.UTC(2024, 11, 20) }],
		[{ refundedAt: Date.UTC(2025, 0, 10) }],
	);
	assert.deepEqual(getYears(purchases), [2024]);
	assertTotals(getFilteredPurchases(purchases, { currency: "EUR", ...getYearRange(2024) }), {
		net: 0,
	});
});

test("keeps refunds without order as negative spending", () => {
	const purchases = build([{}], [{ orderId: "unknown", amount: 300 }]);
	assertTotals(purchases, { net: 700, refunded: 300, orderCount: 1, itemCount: 1 });
});

test("ignores returns without completed refund", () => {
	assertTotals(build([{}], [{ isCompleted: false }]), { net: 1000, refunded: 0 });
});

test("combines price and tax rows of digital items", () => {
	const rows = [{}, { amount: 80 }, { itemId: "I2", amount: 100 }];
	const purchases = build([{}], [], rows);
	assertTotals(purchases, { net: 1599, digitalNet: 599, orderCount: 2, itemCount: 3 });
	assert.equal(purchases[1].category, "Digitale Inhalte");
});

test("never mixes currencies", () => {
	const purchases = build([{}, { orderId: "2" }, { orderId: "3", currency: "GBP", total: 77 }]);
	assert.deepEqual(getCurrencies(purchases), ["EUR", "GBP"]);
	assertTotals(getFilteredPurchases(purchases, { currency: "EUR" }), { net: 2000 });
	assertTotals(getFilteredPurchases(purchases, { currency: "GBP" }), { net: 77 });
	const refund = build([{}], [{ currency: "GBP" }]);
	assertTotals(getFilteredPurchases(refund, { currency: "EUR" }), { net: 1000 });
});

test("uses local time at the turn of the year", () => {
	const purchases = build([
		{ orderedAt: Date.UTC(2024, 11, 31, 22, 59, 59) },
		{ orderId: "2", orderedAt: Date.UTC(2024, 11, 31, 23, 0, 0) },
	]);
	assert.deepEqual(getYears(purchases), [2025, 2024]);
	const only2025 = getFilteredPurchases(purchases, { currency: "EUR", ...getYearRange(2025) });
	assert.deepEqual(
		only2025.map(({ orderId }) => orderId),
		["2"],
	);
	assert.equal(getOrderTimes(only2025)[2][0], 1);
});

test("lists periods without purchases", () => {
	const purchases = build([{}, { orderId: "2", orderedAt: Date.UTC(2025, 5, 1) }]);
	const months = getPeriods(purchases, "months");
	assert.deepEqual(
		months.map(({ net }) => net),
		[1000, 0, 0, 1000],
	);
	assert.equal(months.at(-1).cumulated, 2000);
	assert.equal(getPeriods(purchases, "months", getYearRange(2025)).length, 12);
	assert.deepEqual(getPeriods([], "months"), []);
});

test("starts weeks on Monday, also when clocks change", () => {
	const start = Date.UTC(2025, 2, 24, 12);
	const purchases = build([{ orderedAt: start }, { orderedAt: start + 14 * 86400000 }]);
	const weeks = getPeriods(purchases, "weeks").map((week) => new Date(week.start));
	assert.deepEqual(
		weeks.map((date) => [date.getDate(), date.getDay(), date.getHours()]),
		[
			[24, 1, 0],
			[31, 1, 0],
			[7, 1, 0],
		],
	);
});

const RANKED_ORDERS = [
	{ total: 500, quantity: 2 },
	{ orderId: "2", total: 250 },
	{ orderId: "3", asin: "B2", total: 9900, productName: "Teuer" },
	{ orderId: "4", asin: "B3", total: 99900, productName: "Zurückgegeben" },
];

test("ranks products and orders", () => {
	const purchases = build(RANKED_ORDERS, [{ orderId: "4", amount: 99900 }]);
	const { frequent, expensive, largest } = getRankings(purchases, 5);
	assert.deepEqual([frequent.length, frequent[0].quantity], [1, 3]);
	assert.deepEqual([expensive[0].productName, expensive[0].highestPrice], ["Teuer", 9900]);
	assert.deepEqual([largest[0].productName, largest.length], ["Teuer", 3]);
});

test("returns zeros without purchases", () => {
	assertTotals([], { net: 0, orderCount: 0, averageOrder: 0, medianOrder: 0 });
	assert.deepEqual(getCategories([]), []);
	assert.ok(getOrderTimes([]).every((hours) => hours.every((count) => count === 0)));
});

const SEEDS = Array.from({ length: 20 }, (_, index) => index + 1);

test("net spending matches an independent calculation", () => {
	for (const seed of SEEDS) {
		const { records, expectedNet } = createRandomRecords(seed);
		const { net, ordered, cancelled, refunded } = getTotals(getPurchases(records));
		assert.equal(net, expectedNet);
		assert.equal(net, ordered - cancelled - refunded);
	}
});

test("weeks, months, quarters and years add up to the total", () => {
	for (const seed of SEEDS) {
		const purchases = getPurchases(createRandomRecords(seed).records);
		const { net, orderCount } = getTotals(purchases);
		for (const interval of INTERVALS) {
			const periods = getPeriods(purchases, interval);
			assert.equal(getSum(periods, "net"), net, interval);
			assert.equal(getSum(periods, "orderCount"), orderCount, interval);
			assert.equal(periods.at(-1).cumulated, net, interval);
		}
	}
});

test("categories, weekdays and hours add up to the total", () => {
	for (const seed of SEEDS) {
		const purchases = getPurchases(createRandomRecords(seed).records);
		const { net, orderCount } = getTotals(purchases);
		const add = (a, b) => a + b;
		assert.equal(getSum(getCategories(purchases), "net"), net);
		assert.equal(getWeekdays(purchases).reduce(add), net);
		assert.equal(getOrderTimes(purchases).flat().reduce(add), orderCount);
	}
});

test("year filters add up to the total", () => {
	for (const seed of SEEDS) {
		const purchases = getPurchases(createRandomRecords(seed).records);
		const years = getYears(purchases).map((year) =>
			getTotals(getFilteredPurchases(purchases, { currency: "EUR", ...getYearRange(year) })),
		);
		assert.equal(getSum(years, "net"), getTotals(purchases).net);
		assert.equal(getSum(years, "orderCount"), getTotals(purchases).orderCount);
	}
});
