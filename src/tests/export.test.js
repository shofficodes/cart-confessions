import assert from "node:assert/strict";
import { crc32 } from "node:zlib";
import { test } from "node:test";

import { EXPORT_SHEETS } from "../scripts/config.js";
import { getPurchases } from "../scripts/data/build-purchases.js";
import { getDashboard } from "../scripts/data/build-dashboard.js";
import { getPeriods, getTotals } from "../scripts/data/calculate-spending.js";
import { createExportFile, getExportFileName } from "../scripts/data/create-export.js";
import { getSelection } from "../scripts/data/select-purchases.js";
import { CsvParser } from "../scripts/utils/csv-parser.js";
import { renderCsv } from "../scripts/utils/csv-writer.js";
import { isFormulaLike } from "../scripts/utils/table-types.js";
import { getDayNumber } from "../scripts/utils/xlsx-sheet.js";
import { createRandomRecords } from "./helpers/create-records.js";
import { readXlsx, readZip } from "./helpers/read-xlsx.js";

process.env.TZ = "Europe/Berlin";

const ALL = { period: "all", from: "", to: "", currency: "EUR" };
const YEAR = { ...ALL, period: "2023" };
const CUSTOM = { ...ALL, period: "custom", from: "2021-03-10", to: "2022-08-20" };
const PERIODS = [
	["all years", ALL],
	["a year", YEAR],
	["a custom range", CUSTOM],
];
const SHEET_IDS = EXPORT_SHEETS.map(({ id }) => id);
const RANDOM = getPurchases(createRandomRecords(7).records);
const ORDER_TITLES = [
	...["Datum", "Bestellnummer", "Artikel", "Kategorie", "Menge", "Einzelpreis"],
	...["Bestellwert", "Erstattet", "Gesamt", "Status"],
];
const DAY_NAMES = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

/**
 * Builds purchases from order items.
 * @param {object[]} items - Fields that differ from the default item.
 * @param {object[]} [refunds] - Order ID and amount of completed refunds.
 * @returns {object[]} Purchases.
 */
function build(items, refunds = []) {
	const defaults = { orderedAt: Date.UTC(2025, 2, 1, 12), productName: "Artikel", total: 1000 };
	const orders = items.map((item, index) => ({
		...{ orderId: `${index}`, asin: `B${index}`, department: "Kitchen", quantity: 1 },
		...{ currency: "EUR", isCancelled: false, ...defaults, ...item },
	}));
	const details = { currency: "EUR", isCompleted: true, refundedAt: Date.UTC(2025, 6) };
	const allRefunds = refunds.map((refund) => ({ ...details, ...refund }));
	return getPurchases({ orders, digitalRows: [], refunds: allRefunds });
}

/**
 * Creates a workbook and reads it again.
 * @param {object[]} purchases - All purchases.
 * @param {object} [filter] - Period and currency.
 * @param {string[]} [sheetIds] - Selected sheets.
 * @returns {Promise<Map<string, object[]>>} Rows per sheet name.
 */
async function getWorkbook(purchases, filter = ALL, sheetIds = SHEET_IDS) {
	return readXlsx(await createExportFile(purchases, filter, { format: "xlsx", sheetIds }));
}

/**
 * Creates a CSV file and reads it again.
 * @param {object[]} purchases - All purchases.
 * @param {object} [filter] - Period and currency.
 * @returns {Promise<{text: string, rows: string[][]}>} Decoded text and cells.
 */
async function getCsvRows(purchases, filter = ALL) {
	const file = await createExportFile(purchases, filter, { format: "csv", sheetIds: [] });
	const text = Buffer.from(await file.arrayBuffer()).toString("utf8");
	const rows = [];
	const parser = new CsvParser(";", (cells) => rows.push(cells));
	parser.push(text.slice(1));
	parser.finish();
	return { text, rows };
}

/**
 * Adds up a column without its heading, in cents.
 * @param {object[]} rows - Rows of a sheet.
 * @param {string} column - Column letter.
 * @returns {number} Sum.
 */
function addColumn(rows, column) {
	return rows.slice(1).reduce((sum, row) => sum + Math.round((row[column] ?? 0) * 100), 0);
}

/**
 * Finds a value of the overview sheet.
 * @param {Map<string, object[]>} workbook - Workbook.
 * @param {string} label - Text in the first column.
 * @returns {string|number} Value in the second column.
 */
function getOverviewValue(workbook, label) {
	return workbook.get("Übersicht").find(({ A, B }) => A === label && B !== undefined).B;
}

PERIODS.forEach(([name, filter]) => {
	test(`all sheets add up to the spending in the dashboard for ${name}`, async () => {
		const workbook = await getWorkbook(RANDOM, filter);
		const totals = getTotals(getSelection(RANDOM, filter).items);
		const sums = { Bestellungen: "I", Monate: "B", Quartale: "B", Wochen: "D", Jahre: "B" };
		Object.entries({ ...sums, Kategorien: "B", Wochentage: "B" }).forEach(([sheet, column]) => {
			assert.equal(addColumn(workbook.get(sheet), column), totals.net, sheet);
		});
		assert.equal(Math.round(getOverviewValue(workbook, "Ausgaben") * 100), totals.net);
		const deducted = addColumn(workbook.get("Erstattungen und Stornos"), "G");
		assert.equal(deducted, totals.cancelled + totals.refunded);
	});
});

PERIODS.forEach(([name, filter]) => {
	test(`all sheets count the same orders for ${name}`, async () => {
		const workbook = await getWorkbook(RANDOM, filter);
		const { orderCount } = getTotals(getSelection(RANDOM, filter).items);
		const counts = { Monate: "C", Quartale: "C", Wochen: "E", Jahre: "C", Wochentage: "C" };
		Object.entries({ ...counts, Einkaufszeiten: "I" }).forEach(([sheet, column]) => {
			assert.equal(addColumn(workbook.get(sheet), column) / 100, orderCount, sheet);
		});
		assert.equal(getOverviewValue(workbook, "Bestellungen"), orderCount);
	});
});

PERIODS.forEach(([name, filter]) => {
	test(`the CSV file adds up to the spending in the dashboard for ${name}`, async () => {
		const { rows } = await getCsvRows(RANDOM, filter);
		const { net } = getTotals(getSelection(RANDOM, filter).items);
		const cents = rows.slice(1).map((cells) => Number(cells[8].replace(",", "")));
		assert.equal(
			cents.reduce((sum, value) => sum + value, 0),
			net,
		);
	});
});

test("months match the dashboard calculation one by one", async () => {
	const rows = (await getWorkbook(RANDOM)).get("Monate").slice(1);
	const periods = getPeriods(RANDOM, "months");
	assert.deepEqual(
		rows.map(({ A, B, C }) => [A, Math.round(B * 100), C]),
		periods.map(({ start, net, orderCount }) => [getDayNumber(start), net, orderCount]),
	);
});

test("the change of a year matches the dashboard", async () => {
	const rows = (await getWorkbook(RANDOM, YEAR)).get("Jahre");
	const { figures } = getDashboard(RANDOM, YEAR, "months");
	const percent = (rows[1].E * 100).toFixed(1).replace(".", ",");
	assert.equal(rows.length, 2);
	assert.match(figures[0].detail, new RegExp(`^\\+?${percent}\\s%`));
});

test("orders contain dates and amounts as numbers", async () => {
	const purchases = build(
		[{ orderId: "A-1", productName: "Lampe", quantity: 2, total: 2999 }],
		[{ orderId: "A-1", amount: 500 }],
	);
	const [heading, row] = (await getWorkbook(purchases)).get("Bestellungen");
	assert.deepEqual(Object.values(heading), ORDER_TITLES);
	assert.deepEqual(Object.values(row), [
		...[45717, "A-1", "Lampe", "Haushalt & Küche", 2, 15, 29.99, 5, 24.99],
		"Teilweise erstattet",
	]);
});

test("days follow the local time zone and the calendar of Excel", () => {
	assert.equal(getDayNumber(new Date(2025, 0, 1, 0, 30).getTime()), 45658);
	assert.equal(getDayNumber(new Date(2025, 5, 30, 23, 59).getTime()), 45838);
	assert.equal(getDayNumber(new Date(2024, 1, 29).getTime()), 45351);
});

test("cancelled items are only listed as cancellation", async () => {
	const purchases = build([{ total: 1000 }, { total: 700, isCancelled: true, quantity: 0 }]);
	const workbook = await getWorkbook(purchases);
	assert.equal(workbook.get("Bestellungen").length, 2);
	const [, { E: kind, F: ordered, G: deducted }] = workbook.get("Erstattungen und Stornos");
	assert.deepEqual([kind, ordered, deducted], ["Storniert", 7, 7]);
	assert.equal(getOverviewValue(workbook, "abzüglich Stornos"), -7);
});

test("a refund without order is exported as negative amount", async () => {
	const purchases = build([{ total: 1000 }], [{ orderId: "unknown", amount: 300 }]);
	const row = (await getWorkbook(purchases)).get("Bestellungen").at(-1);
	assert.deepEqual([row.C, row.F, row.I], ["Ohne Bezeichnung", undefined, -3]);
	assert.equal(row.J, "Erstattung ohne Bestellung");
});

test("empty sheets contain a note", async () => {
	const rows = (await getWorkbook(build([{}]))).get("Erstattungen und Stornos");
	assert.deepEqual(rows[1], { A: "Keine Einträge in diesem Zeitraum" });
});

test("only selected sheets are created, in a fixed order", async () => {
	const workbook = await getWorkbook(build([{}]), ALL, ["times", "orders", "overview"]);
	assert.deepEqual([...workbook.keys()], ["Übersicht", "Bestellungen", "Einkaufszeiten"]);
	assert.deepEqual(Object.values(workbook.get("Einkaufszeiten")[0]).slice(1, 8), DAY_NAMES);
});

test("sheet names respect the limits of Excel", () => {
	EXPORT_SHEETS.forEach(({ title }) => {
		assert.ok(title.length <= 31);
		assert.doesNotMatch(title, /[\\/?*[\]:]/);
	});
});

test("special characters survive in both formats", async () => {
	const productName = `Größe "L"; <b>Tom & Jerry's</b>\nzweite Zeile, 5 € 🎁 _x0041_`;
	const purchases = build([{ productName }]);
	const [, row] = (await getWorkbook(purchases)).get("Bestellungen");
	assert.equal(row.C.replace("_x005F_", "_"), productName);
	const { rows } = await getCsvRows(purchases);
	assert.equal(rows[1][2], productName);
	assert.equal(rows.length, 2);
});

test("characters that XML forbids and overlong texts do not damage the workbook", async () => {
	const purchases = build([{ productName: `A\u0000\u000B\uFFFEB${"x".repeat(40000)}` }]);
	const [, row] = (await getWorkbook(purchases)).get("Bestellungen");
	assert.equal(row.C.length, 32767);
	assert.ok(row.C.startsWith("ABx"));
});

test("texts that look like formulas are recognized", () => {
	["=1+1", "+49 1", "-10 Grad", "@SUM(A1)", " =1", "\t=1", "\rText", "＝1+1"].forEach((text) =>
		assert.ok(isFormulaLike(text), text),
	);
	["Lampe", "3=4", "A-1", "000-0000000-0000001", ""].forEach((text) =>
		assert.ok(!isFormulaLike(text), text),
	);
});

test("the CSV file disarms formulas in texts but keeps negative amounts", async () => {
	const formula = '=HYPERLINK("https://example.com";"Klick")';
	const items = [{ productName: formula, orderId: "@A1" }];
	const { rows } = await getCsvRows(build(items, [{ orderId: "x", amount: 300 }]));
	assert.equal(rows[1][2], `'${formula}`);
	assert.equal(rows[1][1], "'@A1");
	assert.equal(rows[2][8], "-3,00");
});

test("the workbook stores formulas as quoted text", async () => {
	const purchases = build([{ productName: "=1+1" }]);
	const options = { format: "xlsx", sheetIds: SHEET_IDS };
	const file = await createExportFile(purchases, ALL, options);
	const files = readZip(Buffer.from(await file.arrayBuffer()));
	const [, style] = files["xl/worksheets/sheet2.xml"].match(/<c r="C2" s="(\d+)" t="s">/);
	const styles = files["xl/styles.xml"].match(/<cellXfs.*?<\/cellXfs>/)[0].match(/<xf .*?>/g);
	assert.match(styles[style], /quotePrefix="1"/);
	assert.ok(Object.values(files).every((xml) => !xml.includes("<f>")));
});

test("a manipulated currency code never reaches the number format", async () => {
	const currency = '"X"&<';
	const options = { format: "xlsx", sheetIds: SHEET_IDS };
	const file = await createExportFile(build([{ currency }]), { ...ALL, currency }, options);
	const files = readZip(Buffer.from(await file.arrayBuffer()));
	assert.match(files["xl/styles.xml"], /formatCode="#,##0.00"/);
});

test("the CSV file suits German spreadsheets", async () => {
	const { text } = await getCsvRows(build([{ total: 123456 }]));
	const [header, row, end] = text.split("\r\n");
	assert.ok(header.startsWith("\uFEFFDatum;Bestellnummer;"));
	assert.equal(
		row,
		"01.03.2025;0;Artikel;Haushalt & Küche;1;1234,56;1234,56;0,00;1234,56;Bestellt;EUR",
	);
	assert.equal(end, "");
});

test("empty values stay empty in the CSV file", () => {
	const columns = ["text", "money", "date"].map((type) => ({ title: type, type }));
	assert.equal(
		[...renderCsv(columns, [[null, null, null]])].join(""),
		"\uFEFFtext;money;date\r\n;;\r\n",
	);
});

test("currencies are never mixed", async () => {
	const purchases = build([{ total: 1000 }, { total: 500, currency: "GBP" }]);
	const { rows } = await getCsvRows(purchases, { ...ALL, currency: "GBP" });
	assert.deepEqual([rows.length, rows[1][8], rows[1][10]], [2, "5,00", "GBP"]);
	const workbook = await getWorkbook(purchases, { ...ALL, currency: "GBP" });
	assert.equal(getOverviewValue(workbook, "Ausgaben"), 5);
});

test("file names contain period and currency", () => {
	const years = [2019, 2026].map((year) => ({ orderedAt: Date.UTC(year, 5) }));
	const purchases = build(years);
	const getName = (filter, items = purchases) => getExportFileName(items, filter, "xlsx");
	assert.equal(getName(ALL), "amazon-ausgaben-2019-2026.xlsx");
	assert.equal(getName(YEAR), "amazon-ausgaben-2023.xlsx");
	assert.equal(getName(CUSTOM), "amazon-ausgaben-zeitraum.xlsx");
	assert.equal(getName(ALL, build(years.slice(1))), "amazon-ausgaben-2026.xlsx");
	const mixed = build([...years, { currency: "GBP" }]);
	assert.equal(getName({ ...ALL, currency: "GBP" }, mixed), "amazon-ausgaben-2025-gbp.xlsx");
});

test("the archive contains correct checksums", async () => {
	const options = { format: "xlsx", sheetIds: SHEET_IDS };
	const file = await createExportFile(RANDOM, ALL, options);
	const archive = Buffer.from(await file.arrayBuffer());
	Object.entries(readZip(archive)).forEach(([name, text]) => {
		const checksum = Buffer.alloc(4);
		checksum.writeUInt32LE(crc32(text));
		assert.ok(archive.includes(checksum), name);
	});
});
