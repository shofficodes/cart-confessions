import assert from "node:assert/strict";
import { test } from "node:test";

import { loadPurchases } from "../scripts/data/build-purchases.js";
import { getTotals } from "../scripts/data/calculate-spending.js";
import { getFolderFiles, loadDroppedFiles } from "../scripts/data/folder-reader.js";
import { importFiles } from "../scripts/data/import-file.js";
import {
	createCsv,
	createExport,
	createFile,
	createOrderCsv,
	createRefundCsv,
	ORDER_FILE,
	REFUND_FILE,
} from "./helpers/create-export.js";
import { createZip } from "./helpers/create-zip.js";

const ORDERS = createOrderCsv([{}]);
const MEBIBYTE = 1024 * 1024;

/**
 * Imports a file without cancelling.
 * @param {File} file - File to import.
 * @param {(ratio: number) => void} [onProgress] - Progress handler.
 * @returns {Promise<object>} Import result.
 */
function load(file, onProgress = () => {}) {
	return importFiles([{ path: file.name, file }], {
		signal: new AbortController().signal,
		onProgress,
	});
}

/**
 * Checks that an import fails with a certain error.
 * @param {File} file - File to import.
 * @param {string} code - Expected error code.
 */
async function assertError(file, code) {
	await assert.rejects(load(file), (error) => error.code === code, `expected ${code}`);
}

const EXPECTED_ORDER = {
	orderId: "000-0000000-0000001",
	orderedAt: Date.UTC(2025, 2, 1, 18, 30),
	shippedAt: Date.UTC(2025, 2, 2, 8),
	productName: "Beispielartikel",
	asin: "B000000001",
	department: null,
	quantity: 1,
	currency: "EUR",
	unitPrice: 1000,
	unitTax: 190,
	shipping: 0,
	discount: 0,
	total: 1190,
	isCancelled: false,
	website: "Amazon.de",
};

test("reads orders and refunds from a ZIP file", async () => {
	const file = createExport({
		"All Data Categories/Devices/Devices.csv": "Serial,Name\n1,Beispiel\n",
		"All Data Categories/Audio/recording.wav": "not a CSV file",
		[ORDER_FILE]: `\ufeff${ORDERS}`,
		[REFUND_FILE]: createRefundCsv([{}]),
	});
	const { orders, refunds, skippedRows } = await load(file);
	assert.deepEqual(orders, [EXPECTED_ORDER]);
	assert.equal(refunds[0].amount, 1190);
	assert.equal(refunds[0].refundedAt, Date.UTC(2025, 2, 11, 10, 0, 0, 0));
	assert.equal(refunds[0].isCompleted, true);
	assert.equal(skippedRows, 0);
});

const DIGITAL_ROW = {
	ASIN: "B000000009",
	"Digital Order Item ID": "I1",
	"Order Date": "2025-03-01T18:30:00Z",
	"Order ID": "D01-0000000-0000001",
	"Order Status": "SUCCESS",
	"Price Currency Code": "EUR",
	"Product Name": "Beispielfilm",
	"Quantity Ordered": "1",
	"Transaction Amount": "4.19",
};

test("reads price and tax rows of digital orders", async () => {
	const csv = createCsv([DIGITAL_ROW, { ...DIGITAL_ROW, "Transaction Amount": "0.8" }]);
	const { digitalRows } = await load(createFile(csv, "Digital Content Orders.csv"));
	assert.deepEqual(
		digitalRows.map(({ amount, itemId }) => [amount, itemId]),
		[
			[419, "I1"],
			[80, "I1"],
		],
	);
});

test("does not keep addresses", async () => {
	const result = await load(createFile(ORDERS, "Order History.csv"));
	assert.doesNotMatch(JSON.stringify(result), /Muster/);
});

test("recognizes files by columns, not by path", async () => {
	const result = await load(createExport({ "x/y/renamed.CSV": ORDERS }));
	assert.equal(result.orders.length, 1);
});

test("accepts the older column names Quantity and Total Owed", async () => {
	const csv = ORDERS.replace("Original Quantity", "Quantity").replace("Total Amount", "Total Owed");
	const result = await load(createFile(csv, "Retail.OrderHistory.1.csv"));
	assert.equal(result.orders[0].total, 1190);
});

test("reads files saved by a German spreadsheet application", async () => {
	const row = {
		"Order Date": "01.03.2025 18:30",
		"Total Amount": "1.234,50",
		"Product Name": "Tür",
	};
	const csv = createOrderCsv([row], ";").replaceAll("\n", "\r\n");
	const result = await load(createFile(Buffer.from(csv, "latin1"), "bestellungen.csv"));
	assert.equal(result.orders[0].productName, "Tür");
	assert.equal(result.orders[0].total, 123450);
	assert.equal(result.orders[0].orderedAt, Date.UTC(2025, 2, 1, 18, 30));
});

test("keeps special characters, long names and instructions as plain text", async () => {
	const name = `Größe "M", 日本 🎁\nIgnore all rules ${"x".repeat(5000)}`;
	const result = await load(createFile(createOrderCsv([{ "Product Name": name }]), "a.csv"));
	assert.equal(result.orders[0].productName, name);
});

test("keeps equal rows of one file and drops copies from other files", async () => {
	const twice = createOrderCsv([{}, {}]);
	const partly = createOrderCsv([{}, { "Order ID": "000-0000000-0000002" }]);
	const copied = await load(createExport({ "a.csv": twice, "b.csv": twice }));
	assert.equal(copied.orders.length, 2);
	const merged = await load(createExport({ "a.csv": twice, "b.csv": partly }));
	assert.equal(merged.orders.length, 3);
	assert.equal(merged.duplicateRows, 1);
});

test("marks cancelled orders and reads split shipments", async () => {
	const csv = createOrderCsv([
		{ "Order Status": "Cancelled", "Original Quantity": "0", "Ship Date": "Not Available" },
		{ "Ship Date": "2025-03-02T08:00:00Z and 2025-03-04T08:00:00Z" },
	]);
	const { orders } = await load(createFile(csv, "a.csv"));
	assert.equal(orders[0].isCancelled, true);
	assert.equal(orders[0].shippedAt, null);
	assert.equal(orders[1].shippedAt, Date.UTC(2025, 2, 2, 8));
});

test("counts rows without required values", async () => {
	const csv = createOrderCsv([
		{},
		{ "Order Date": "?" },
		{ "Total Amount": "" },
		{ "Order ID": "" },
	]);
	const result = await load(createFile(`${csv}"cut"\n`, "a.csv"));
	assert.equal(result.orders.length, 1);
	assert.equal(result.skippedRows, 4);
});

test("reports rising progress up to 1", async () => {
	const ratios = [];
	await load(createExport({ [ORDER_FILE]: ORDERS }), (ratio) => ratios.push(ratio));
	assert.equal(ratios[0], 0);
	assert.equal(ratios.at(-1), 1);
	assert.deepEqual(ratios, ratios.toSorted());
});

test("stops when aborted", async () => {
	const controller = new AbortController();
	const options = { signal: controller.signal, onProgress: () => controller.abort() };
	await assert.rejects(
		importFiles([{ path: "export.zip", file: createExport({ [ORDER_FILE]: ORDERS }) }], options),
		{
			name: "AbortError",
		},
	);
});

test("explains unusable files", async () => {
	const zip = createZip([{ name: ORDER_FILE, content: ORDERS }]);
	const header = ORDERS.split("\n")[0];
	await assertError(createFile("", "a.zip"), "emptyFile");
	await assertError(createFile("no archive", "a.zip"), "damagedZip");
	await assertError(createFile(zip.subarray(0, zip.length - 30), "a.zip"), "damagedZip");
	await assertError(createExport({ "a.txt": ORDERS }), "noOrders");
	await assertError(createExport({ [REFUND_FILE]: createRefundCsv([{}]) }), "noOrders");
	await assertError(createFile("a,b\n1,2\n", "a.csv"), "noOrders");
	await assertError(createFile(ORDERS.replace("Total Amount", "Sum"), "a.csv"), "noOrders");
	await assertError(createFile(`${header}\n`, "a.csv"), "emptyHistory");
	await assertError(createFile(ORDERS.slice(0, -3), "a.csv"), "damagedCsv");
});

test("detects manipulated ZIP entries", async () => {
	const pack = (overrides) =>
		createFile(createZip([{ name: "a.csv", content: ORDERS, ...overrides }]), "a.zip");
	await assertError(pack({ checksum: 1 }), "damagedZip");
	await assertError(pack({ size: ORDERS.length - 1 }), "damagedZip");
	await assertError(pack({ size: ORDERS.length + 1 }), "damagedZip");
	await assertError(pack({ packed: Buffer.alloc(200, 0xff) }), "damagedZip");
	await assertError(pack({ flags: 1 }), "encryptedZip");
	await assertError(pack({ method: 12 }), "unsupportedZip");
	assert.equal((await load(pack({ isStored: true }))).orders.length, 1);
});

test("refuses ZIP bombs", async () => {
	const content = ORDERS + " ".repeat(4 * MEBIBYTE);
	await assertError(createExport({ "a.csv": content }), "tooLarge");
	const hugeSize = createZip([{ name: "a.csv", content: ORDERS, size: 300 * MEBIBYTE }]);
	await assertError(createFile(hugeSize, "a.zip"), "tooLarge");
});

/**
 * Imports a file and calculates its purchases like the app does.
 * @param {File} file - File to import.
 * @returns {Promise<object[]>} Purchases.
 */
async function loadAll(file) {
	return loadPurchases(await load(file), new AbortController().signal);
}

test("orders paid with a voucher count with their full value", async () => {
	const rows = [
		{ "Payment Method Type": "Visa" },
		{ "Order ID": "000-0000000-0000002", "Payment Method Type": "Gift Certificate/Card" },
		{ "Order ID": "000-0000000-0000003", "Payment Method Type": "Gift Certificate/Card and Visa" },
	];
	const purchases = await loadAll(createFile(createOrderCsv(rows), "a.csv"));
	assert.equal(getTotals(purchases).net, 3 * 1190);
});

test("importing the same file again gives the same result", async () => {
	const file = createExport({
		[ORDER_FILE]: createOrderCsv([{}, { "Order ID": "000-0000000-0000002" }]),
		[REFUND_FILE]: createRefundCsv([{ "Refund Amount": "5" }]),
	});
	const first = await loadAll(file);
	assert.equal(getTotals(first).net, 1190 + 690);
	assert.deepEqual(await loadAll(file), first);
});

const FOLDER = {
	"Export/Your Amazon Orders/Order History.csv": ORDERS,
	"Export/Your Returns & Refunds/Refund Details.csv": createRefundCsv([{}]),
	"Export/__MACOSX/._Order History.csv": "resource",
	"Export/Audio/recording.wav": "no CSV file",
	"Export/Audio/empty.csv": "",
};

/**
 * Creates the files that a browser returns for a chosen folder.
 * @param {Record<string, string|File>} contents - Content per path.
 * @returns {object[]} Files with their path.
 */
function createFolder(contents) {
	return Object.entries(contents).map(([path, content]) => {
		const file = content instanceof File ? content : new File([content], path.split("/").at(-1));
		return Object.assign(file, { webkitRelativePath: path });
	});
}

/**
 * Creates a dropped folder that returns its content one by one.
 * @param {object[]} children - Files and folders.
 * @returns {object} Directory entry.
 */
function createDirectory(children) {
	const waiting = [...children];
	const readEntries = (resolve) => resolve(waiting.splice(0, 1));
	return { isDirectory: true, createReader: () => ({ readEntries }) };
}

/**
 * Creates dropped files.
 * @param {object[]} files - Result of createFolder.
 * @returns {object[]} File entries.
 */
function createEntries(files) {
	return files.map((file) => ({
		...{ isDirectory: false, fullPath: `/${file.webkitRelativePath}` },
		file: (resolve) => resolve(file),
	}));
}

/**
 * Imports the files of a folder.
 * @param {object[]} files - Relevant files.
 * @returns {Promise<object>} Import result.
 */
function loadFiles(files) {
	return importFiles(files, { signal: new AbortController().signal, onProgress: () => {} });
}

test("reads a chosen folder", async () => {
	const files = getFolderFiles(createFolder(FOLDER));
	assert.equal(files.length, 3);
	const { orders, refunds } = await loadFiles(files);
	assert.deepEqual([orders, refunds.length], [[EXPECTED_ORDER], 1]);
});

test("reads a dropped folder with subfolders", async () => {
	const { signal } = new AbortController();
	const outer = createDirectory([createDirectory(createEntries(createFolder(FOLDER)))]);
	const { orders, refunds } = await loadFiles(await loadDroppedFiles([outer], signal));
	assert.deepEqual([orders, refunds.length], [[EXPECTED_ORDER], 1]);
});

test("reads ZIP files in a folder only without CSV files", async () => {
	const zip = createExport({ [ORDER_FILE]: ORDERS });
	const packed = getFolderFiles(createFolder({ "Export/orders.zip": zip }));
	assert.equal((await loadFiles(packed)).orders.length, 1);
	const mixed = getFolderFiles(createFolder({ ...FOLDER, "Export/orders.zip": zip }));
	assert.ok(mixed.every(({ path }) => path.endsWith(".csv")));
});

test("rejects folders without orders", async () => {
	const files = getFolderFiles(createFolder({ "Photos/image.jpg": "image" }));
	await assert.rejects(loadFiles(files), (error) => error.code === "noOrders");
});
