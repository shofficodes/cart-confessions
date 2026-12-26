import assert from "node:assert/strict";
import { test } from "node:test";

import { parseAmount, parseQuantity } from "../scripts/utils/parse-amount.js";
import { parseDate } from "../scripts/utils/parse-date.js";

const AMOUNTS = [
	["0", 0],
	["7", 700],
	["19.9", 1990],
	["19.99", 1999],
	["1,234.56", 123456],
	["1.234,56", 123456],
	["1.234.567,89", 123456789],
	["1,234,567", 123456700],
	["12,50", 1250],
	["1,234", 123400],
	["0.29", 29],
	["1.005", 101],
	["'-9.99'", -999],
	["-9.99", -999],
	["\u22129,99 €", -999],
	["EUR 1 234,50", 123450],
	[".5", 50],
	["", null],
	[null, null],
	["Not Available", null],
	["1-2", null],
	["=1+1", null],
];

const LAST_MINUTE_OF_2025 = [
	"2025-12-31T23:59:00Z",
	"2025-12-31T23:59:00.000Z",
	"2025-12-31 23:59:00 UTC",
	"2026-01-01T00:59:00+01:00",
	"31.12.2025 23:59",
	"12/31/2025 23:59:00",
];

test("converts amounts to cents", () => {
	for (const [text, cents] of AMOUNTS) {
		assert.equal(parseAmount(text), cents, String(text));
	}
});

test("uses the decimal mark of the file for ambiguous amounts", () => {
	assert.equal(parseAmount("1.234", ","), 123400);
	assert.equal(parseAmount("1,234", ","), 123);
});

test("accepts whole quantities only", () => {
	assert.equal(parseQuantity("3"), 3);
	assert.equal(parseQuantity("2.0"), 2);
	assert.equal(parseQuantity("0"), 0);
	assert.equal(parseQuantity("1.5"), null);
	assert.equal(parseQuantity("-1"), null);
	assert.equal(parseQuantity(null), null);
});

test("converts dates to UTC", () => {
	for (const text of LAST_MINUTE_OF_2025) {
		assert.equal(parseDate(text), Date.UTC(2025, 11, 31, 23, 59), text);
	}
	assert.equal(parseDate("2024-02-29"), Date.UTC(2024, 1, 29));
});

test("rejects impossible dates", () => {
	for (const text of ["2025-02-29", "31.04.2025", "2025-13-01", "2025-01-01T25:00", "soon", null]) {
		assert.equal(parseDate(text), null, String(text));
	}
});
