import assert from "node:assert/strict";
import { test } from "node:test";

import { AMOUNT_RANGE_ERROR, INVALID_AMOUNT_ERROR, RANGE_ERROR } from "../scripts/config.js";
import { getFigures } from "../scripts/data/build-figures.js";
import { getMonthTable } from "../scripts/data/build-month-table.js";
import { getPurchases } from "../scripts/data/build-purchases.js";
import { getRecordList } from "../scripts/data/build-record-list.js";
import { getOrders, getTotals } from "../scripts/data/calculate-spending.js";
import { findRecords, getCategoryNames } from "../scripts/data/find-records.js";
import { getSelection } from "../scripts/data/select-purchases.js";
import { getRecordFilter, getRecordFilterError } from "../scripts/utils/record-filter.js";
import { createRandomRecords } from "./helpers/create-records.js";

const FILTER = {
	...{ query: "", period: "all", from: "", to: "", currency: "EUR" },
	...{ min: -Infinity, max: Infinity, category: "", status: "bought", sort: "newest" },
};

/**
 * Creates an order item.
 * @param {string} orderId - Order ID.
 * @param {string} productName - Product name.
 * @param {object} fields - Other fields.
 * @returns {object} Normalized item.
 */
function createItem(orderId, productName, fields) {
	return {
		...{ orderId, productName, asin: productName, department: "Kitchen", quantity: 1 },
		...{ currency: "EUR", isCancelled: false, ...fields },
		orderedAt: new Date(`${fields.day}T12:00`).getTime(),
	};
}

const PURCHASES = getPurchases({
	orders: [
		createItem("A", "Roter Kessel", { day: "2024-05-01", total: 5000 }),
		createItem("A", "Blaue Tasse", { day: "2024-05-01", total: 1000, quantity: 2 }),
		createItem("000-0000000-0000001", "Kabel", {
			day: "2025-02-01",
			total: 800,
			department: "Electronics",
		}),
		createItem("C", "Topf", { day: "2025-03-01", total: 3000, isCancelled: true }),
	],
	digitalRows: [],
	refunds: [
		{
			orderId: "000-0000000-0000001",
			currency: "EUR",
			isCompleted: true,
			refundedAt: 0,
			amount: 300,
		},
	],
});

/**
 * Searches and returns the names of the results.
 * @param {string} kind - "orders" or "items".
 * @param {object} changes - Fields of the filter.
 * @returns {string[]} Names in the order of the list.
 */
function find(kind, changes) {
	const list = getRecordList(PURCHASES, kind, { ...FILTER, ...changes });
	return list.getEntries(list.total).map(({ name }) => name);
}

test("lists orders and items without cancellations", () => {
	assert.deepEqual(find("orders", {}), ["Kabel", "Roter Kessel + 1 weitere"]);
	assert.deepEqual(find("items", { sort: "highest" }), ["Roter Kessel", "Blaue Tasse", "Kabel"]);
	assert.deepEqual(find("orders", { status: "cancelled" }), ["Topf"]);
	assert.deepEqual(find("orders", { status: "refunded" }), ["Kabel"]);
	assert.deepEqual(find("items", { status: "digital" }), []);
});

test("searches names, categories and order IDs in any order", () => {
	assert.deepEqual(find("orders", { query: "tasse" }), ["Blaue Tasse + 1 weitere"]);
	assert.deepEqual(find("orders", { query: " KESSEL roter " }), ["Roter Kessel + 1 weitere"]);
	assert.equal(find("orders", { query: "kessel tasse" }).length, 1);
	assert.deepEqual(find("items", { query: "kessel tasse" }), []);
	assert.deepEqual(find("orders", { query: "<b>" }), []);
	assert.deepEqual(find("orders", { query: "0000001" }), ["Kabel"]);
	assert.deepEqual(find("orders", { query: "000" }), []);
});

test("filters by time, value and category", () => {
	assert.deepEqual(find("orders", { period: "2025" }), ["Kabel"]);
	const range = { period: "custom", from: "2024-05-01", to: "2024-05-01" };
	assert.equal(find("items", range).length, 2);
	assert.deepEqual(find("orders", { min: 501 }), ["Roter Kessel + 1 weitere"]);
	assert.deepEqual(find("orders", { min: 500, max: 500 }), ["Kabel"]);
	const [electronics] = getCategoryNames(PURCHASES);
	assert.deepEqual(find("items", { category: electronics }), ["Kabel"]);
	assert.deepEqual(find("orders", { currency: "USD" }), []);
});

test("both lists match the key figures", () => {
	for (const seed of [1, 2, 3, 4, 5]) {
		const { records } = createRandomRecords(seed);
		const purchases = getPurchases(records);
		const { items } = getSelection(purchases, FILTER);
		const known = items.filter(({ isRefundOnly }) => !isRefundOnly);
		for (const kind of ["orders", "items"]) {
			const sum = findRecords(purchases, kind, FILTER).reduce((a, { value }) => a + value, 0);
			assert.equal(sum, getTotals(known).net);
		}
		assert.equal(findRecords(purchases, "orders", FILTER).length, getOrders(items).length);
	}
});

test("checks the fields of the filter form", () => {
	const values = { period: "all", from: "", to: "", min: "", max: "" };
	assert.equal(getRecordFilterError(values), "");
	assert.equal(getRecordFilterError({ ...values, min: "viel" }), INVALID_AMOUNT_ERROR);
	assert.equal(getRecordFilterError({ ...values, min: "9,50", max: "9" }), AMOUNT_RANGE_ERROR);
	const dates = { period: "custom", from: "2025-02-01", to: "2025-01-01" };
	assert.equal(getRecordFilterError({ ...values, ...dates }), RANGE_ERROR);
	assert.equal(getRecordFilter({ ...values, max: "1.234,5 €" }).max, 123450);
});

test("the first month of the table is the most expensive one", () => {
	const { rows } = getMonthTable(PURCHASES, FILTER);
	assert.deepEqual(
		rows.map(([month, , orders]) => [month, orders]),
		[
			["Mai 2024", "1"],
			["Februar 2025", "1"],
		],
	);
	const month = getFigures(getSelection(PURCHASES, FILTER)).at(-1);
	assert.equal(month.detail, rows[0][1]);
	assert.equal(month.action.dialog, "months");
});
