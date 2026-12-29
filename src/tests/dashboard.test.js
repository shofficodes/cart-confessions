import assert from "node:assert/strict";
import { test } from "node:test";

import { getDashboard } from "../scripts/data/build-dashboard.js";
import { getOrderDetails } from "../scripts/data/build-order-details.js";
import { getPurchases } from "../scripts/data/build-purchases.js";
import { getDateFields, getSelection } from "../scripts/data/select-purchases.js";
import { getAxisTop, getLevel } from "../scripts/utils/chart-scale.js";
import { getPeriodLabels, getWeekNumber } from "../scripts/utils/format-date.js";
import { formatRoundMoney } from "../scripts/utils/format-money.js";
import { createRandomRecords } from "./helpers/create-records.js";

process.env.TZ = "Europe/Berlin";

const ALL = { period: "all", from: "", to: "", currency: "EUR" };

/**
 * Builds purchases from orders with one item each.
 * @param {[string, number, object?][]} orders - Local time, value in cents and other fields.
 * @param {object[]} [refunds] - Refunds, the order ID is the position of the order.
 * @returns {object[]} Purchases.
 */
function build(orders, refunds = []) {
	const items = orders.map(([time, total, item], index) => ({
		...{ orderId: `${index}`, orderedAt: new Date(time).getTime(), total },
		...{ productName: `Artikel ${index}`, asin: `B${index}`, department: "Kitchen" },
		...{ quantity: 1, currency: "EUR", isCancelled: false, ...item },
	}));
	const details = { currency: "EUR", isCompleted: true, refundedAt: Date.UTC(2025, 6) };
	return getPurchases({
		orders: items,
		digitalRows: [],
		refunds: refunds.map((refund) => ({ ...details, ...refund })),
	});
}

/**
 * Removes the narrow spaces that German number formats contain.
 * @param {string} text - Formatted text.
 * @returns {string} Text with normal spaces.
 */
function clean(text) {
	return text.replace(/\s/g, " ");
}

/**
 * Reads formatted amounts and adds them up in cents.
 * @param {string[]} texts - Amounts such as "1.234,56 €".
 * @returns {number} Sum in cents.
 */
function addAmounts(texts) {
	return texts.reduce((sum, text) => sum + Number(text.replace(/[^\d-]/g, "")), 0);
}

const TWO_YEARS = [
	["2024-02-10T12:00", 10000],
	["2024-11-10T12:00", 5000],
	["2025-02-09T21:00", 11000],
	["2025-03-02T21:30", 3000],
];

test("compares the last year only with the same part of the previous year", () => {
	const [spending] = getDashboard(build(TWO_YEARS), { ...ALL, period: "2025" }, "months").figures;
	assert.deepEqual(
		[spending.label, clean(spending.value), spending.detail],
		["Ausgaben 2025", "140,00 €", "+40,0 % zum Vorjahreszeitraum"],
	);
});

test("does not compare a year without previous spending", () => {
	const [spending] = getDashboard(build(TWO_YEARS), { ...ALL, period: "2024" }, "months").figures;
	assert.equal(spending.detail, "Kein Vergleich zum Vorjahr");
});

const EXPECTED_FIGURES = [
	"Ausgaben gesamt|280,00 €|seit Februar 2024",
	"Bestellungen|4|ca. 0,3 pro Monat",
	"Artikel|4|1 pro Bestellung",
	"Ø pro Bestellung|70,00 €|Median 75,00 €",
	"Erstattet|10,00 €|bei 1 Bestellung",
	"Teuerster Monat|Feb 2024|100,00 €",
];

test("formats all key figures", () => {
	const purchases = build(TWO_YEARS, [{ orderId: "2", amount: 1000 }]);
	const { figures } = getDashboard(purchases, ALL, "months");
	assert.deepEqual(
		figures.map(({ label, value, detail }) => clean([label, value, detail].join("|"))),
		EXPECTED_FIGURES,
	);
});

test("explains the net spending", () => {
	const purchases = build(
		[...TWO_YEARS, ["2025-04-01T12:00", 700, { isCancelled: true }]],
		[{ orderId: "2", amount: 1000 }],
	);
	assert.equal(
		clean(getDashboard(purchases, ALL, "months").balance),
		"Bestellwert 297,00 € − Stornos 7,00 € − Erstattungen 10,00 € = 280,00 €",
	);
});

const MARCH = [
	["2025-03-01T00:00", 100],
	["2025-03-31T23:59:59", 200],
	["2025-04-01T00:00", 400],
];

test("includes both days of a custom range", () => {
	const purchases = build(MARCH);
	const getNets = (from, to) => {
		const filter = { ...ALL, period: "custom", from, to };
		return getSelection(purchases, filter).items.map(({ net }) => net);
	};
	assert.deepEqual(getNets("2025-03-01", "2025-03-31"), [100, 200]);
	assert.deepEqual(getNets("2025-03-31", ""), [200, 400]);
	assert.deepEqual(getNets("", "2025-03-01"), [100]);
	assert.deepEqual(getNets("", ""), [100, 200, 400]);
});

test("starts a custom range with the current period", () => {
	const purchases = build(TWO_YEARS);
	const expected = { from: "2025-01-01", to: "2025-03-02" };
	assert.deepEqual(getDateFields(purchases, { ...ALL, period: "2025" }), expected);
	assert.equal(getDateFields(purchases, ALL).from, "2024-02-10");
});

test("keeps the running total for periods without purchases", () => {
	const filter = { ...ALL, period: "custom", from: "2020-01-01", to: "2020-12-31" };
	const { isEmpty, total } = getDashboard(build(TWO_YEARS), filter, "months");
	assert.equal(isEmpty, true);
	assert.equal(clean(total.value), "290,00 €");
	assert.equal(total.ratios.at(-1), 1);
});

test("shows all months of a year but averages only the covered ones", () => {
	const { trend } = getDashboard(build(TWO_YEARS), { ...ALL, period: "2025" }, "months");
	assert.equal(trend.bars.length, 12);
	assert.equal(trend.bars[1].label, "Feb");
	assert.equal(trend.title, "Ausgaben pro Monat · 2025");
	assert.equal(
		clean(trend.summary),
		"Ø pro Monat 46,67 € · am höchsten: Februar 2025 mit 110,00 €",
	);
});

test("highlights the selected year among all years", () => {
	const { trend } = getDashboard(build(TWO_YEARS), { ...ALL, period: "2025" }, "years");
	assert.deepEqual(
		trend.bars.map(({ label, isSoft }) => [label, isSoft]),
		[
			["2024", true],
			["2025", false],
		],
	);
});

test("mirrors the axis for negative periods", () => {
	const purchases = build(TWO_YEARS, [{ orderId: "unknown", amount: 2000 }]);
	const { trend } = getDashboard(purchases, { ...ALL, period: "2025" }, "months");
	assert.deepEqual(trend.axis.map(clean), ["120 €", "0 €", "-120 €"]);
	assert.equal(trend.bars[6].ratio, -2000 / 12000);
});

test("handles a single order and fully refunded periods", () => {
	const orders = [["2025-02-09T21:00", 999]];
	const single = getDashboard(build(orders), ALL, "weeks");
	assert.equal(single.trend.bars.length, 1);
	assert.equal(single.rankings.frequent.total, 0);
	assert.match(single.times.summary, /sonntags zwischen 20 und 22 Uhr \(1 Bestellung\)/);
	const refunded = getDashboard(build(orders, [{ orderId: "0", amount: 999 }]), ALL, "months");
	assert.equal(refunded.categories.list[0].share, "–");
	assert.equal(refunded.figures.at(-1).value, "–");
	assert.equal(refunded.rankings.expensive.total, 0);
});

test("combines small categories without losing money", () => {
	const names = ["Kitchen", "Electronics", "Toy", "Beauty", "Apparel", "Sports", "Automotive"];
	const departments = [...names, "Grocery", "Office Product", "Baby Product"];
	const orders = departments.map((department, index) => [
		...["2025-01-01T12:00", 1000 - index, { department }],
	]);
	const { list, allCategories, table } = getDashboard(build(orders), ALL, "months").categories;
	assert.equal(list.length, 8);
	assert.equal(allCategories.length, 10);
	assert.equal(allCategories[7].label, table.rows[7][0]);
	assert.equal(allCategories[0].ratio, 1);
	assert.equal(list.at(-1).label, "3 weitere Kategorien");
	assert.equal(addAmounts(table.rows.map((row) => row[1])), 9955);
});

test("rankings show as many entries as requested, the highest first", () => {
	const orders = Array.from({ length: 12 }, (_, index) => ["2025-01-01T12:00", 100 * (index + 1)]);
	const { expensive, largest } = getDashboard(build(orders), ALL, "months").rankings;
	assert.equal(largest.total, 12);
	assert.deepEqual(
		largest.getEntries(2).map(({ value }) => clean(value)),
		["12,00 €", "11,00 €"],
	);
	assert.equal(expensive.getEntries(15).length, 12);
	assert.equal(expensive.getEntries(15).at(-1).name, "Artikel 0");
});

const ORDER = [
	["2025-01-01T12:00", 900],
	["2025-03-02T12:00", 5000, { orderId: "A" }],
	["2025-03-02T12:00", 2000, { orderId: "A", quantity: 2, productName: "" }],
	["2025-03-02T12:00", 700, { orderId: "A", isCancelled: true }],
];

test("the overview of an order matches its entry in the ranking", () => {
	const purchases = build(ORDER, [{ orderId: "A", amount: 2000 }]);
	const [entry] = getDashboard(purchases, ALL, "months").rankings.largest.getEntries(1);
	const { title, summary, sums } = getOrderDetails(purchases, "A", "EUR");
	assert.equal(title, "Bestellung vom 02.03.2025");
	assert.equal(summary, "3 Artikel · Bestellnummer A");
	assert.equal(sums.at(-1).value, entry.value);
	assert.deepEqual(
		sums.map(({ value }) => clean(value)),
		["77,00 €", "-7,00 €", "-20,00 €", "50,00 €"],
	);
});

test("the overview of an order names refunds and cancellations", () => {
	const purchases = build(ORDER, [{ orderId: "A", amount: 2000 }]);
	const { entries } = getOrderDetails(purchases, "A", "EUR");
	assert.match(clean(entries[1].detail), /2 Stück · 20,00 € erstattet$/);
	assert.match(entries[2].detail, /storniert$/);
});

test("all tables match the key figure for every filter", () => {
	const purchases = getPurchases(createRandomRecords(7).records);
	const custom = { period: "custom", from: "2021-02-15", to: "2022-07-03" };
	for (const filter of [ALL, { ...ALL, period: "2022" }, { ...ALL, ...custom }]) {
		for (const interval of ["weeks", "months", "quarters"]) {
			const { figures, trend, categories } = getDashboard(purchases, filter, interval);
			const net = addAmounts([figures[0].value]);
			assert.equal(addAmounts(trend.table.rows.map((row) => row[1])), net);
			assert.equal(addAmounts(categories.table.rows.map((row) => row[1])), net);
		}
	}
});

test("numbers calendar weeks by ISO 8601", () => {
	const getNumber = (text) => getWeekNumber(new Date(`${text}T12:00`).getTime());
	const days = ["2024-12-29", "2024-12-30", "2025-12-29", "2021-01-03", "2020-12-31"];
	assert.deepEqual(days.map(getNumber), [52, 1, 1, 53, 53]);
});

test("labels long charts with the start of each year", () => {
	const starts = Array.from({ length: 15 }, (_, index) => new Date(2023, 10 + index).getTime());
	const labels = getPeriodLabels("months", starts, 1);
	assert.deepEqual(labels.filter(Boolean), ["2024", "2025"]);
	assert.equal(labels[2], "2024");
	assert.deepEqual(getPeriodLabels("months", starts.slice(0, 4), 1)[0], "Nov 23");
});

test("rounds axis, levels and amounts", () => {
	assert.deepEqual([[0], [34200], [100], [-9000]].map(getAxisTop), [100, 40000, 100, 10000]);
	assert.deepEqual([getLevel(0, 9), getLevel(1, 9), getLevel(9, 9), getLevel(0, 0)], [0, 1, 4, 0]);
	const texts = [123456, -30, 99, 200].map((cents) => clean(formatRoundMoney(cents, "EUR")));
	assert.deepEqual(texts, ["1.235 €", "-0,30 €", "0,99 €", "2 €"]);
});
