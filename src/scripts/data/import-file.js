import { isCsvPath } from "../utils/file-type.js";
import { ImportError } from "../utils/import-error.js";
import { getFileLayout } from "./amazon-files.js";
import { loadCsv, loadCsvHeader } from "./csv-reader.js";
import { normalizeRow } from "./normalize-rows.js";
import { loadZipEntries, loadZipEntryStream } from "./zip-reader.js";

const ZIP_START = 0x504b;
const MEBIBYTE = 1024 * 1024;
const MAX_TOTAL_SIZE = 256 * MEBIBYTE;
const MAX_RATIO = 200;
const MIN_SIZE_FOR_RATIO = MEBIBYTE;

/**
 * @typedef {import("./folder-reader.js").ExportFile} ExportFile
 */

/**
 * @typedef {object} Source
 * @property {number} size - Unpacked size in bytes.
 * @property {string} id - Equal for files with the same content.
 * @property {() => Promise<ReadableStream<Uint8Array>>} open - Opens the content from the start.
 */

/**
 * @typedef {object} ImportResult
 * @property {object[]} orders - Order items.
 * @property {object[]} digitalRows - Rows of digital orders, several per item.
 * @property {object[]} refunds - Refunds.
 * @property {number} skippedRows - Rows without a required value.
 * @property {number} duplicateRows - Rows that another file already contained.
 */

/**
 * Stops the import with an error.
 * @param {string} code - Key of IMPORT_ERRORS.
 * @param {boolean} isAffected - Condition for the error.
 */
function validate(code, isAffected) {
	if (isAffected) {
		throw new ImportError(code);
	}
}

/**
 * Checks the first bytes, because file extensions can be wrong.
 * @param {File} file - Chosen file.
 * @returns {Promise<boolean>} True for ZIP files.
 */
async function isZipFile(file) {
	const start = new DataView(await file.slice(0, 2).arrayBuffer());
	return start.byteLength === 2 && start.getUint16(0) === ZIP_START;
}

/**
 * Lists the CSV files of a ZIP file.
 * @param {File} file - ZIP file.
 * @returns {Promise<Source[]>} CSV files. Other files are never opened.
 */
async function loadZipSources(file) {
	const entries = (await loadZipEntries(file)).filter(({ name }) => isCsvPath(name));
	validate(
		"encryptedZip",
		entries.some(({ isEncrypted }) => isEncrypted),
	);
	return entries.map((entry) => ({
		size: entry.size,
		compressedSize: entry.compressedSize,
		id: `${entry.size}-${entry.checksum}`,
		open: () => loadZipEntryStream(file, entry),
	}));
}

/**
 * Lists the CSV files behind a file.
 * @param {ExportFile} exportFile - ZIP or CSV file.
 * @returns {Promise<Source[]>} One source for a CSV file, several for a ZIP file.
 */
async function loadFileSources({ path, file }) {
	if (await isZipFile(file)) {
		return loadZipSources(file);
	}
	validate("damagedZip", !isCsvPath(path));
	const open = async () => file.stream();
	return [{ size: file.size, compressedSize: file.size, id: path, open }];
}

/**
 * Lists the CSV files behind all files. Empty files only matter if there is nothing else.
 * @param {ExportFile[]} files - Single file or relevant files of a folder.
 * @returns {Promise<Source[]>} All CSV files.
 */
async function loadSources(files) {
	const filled = files.filter(({ file }) => file.size > 0);
	validate("emptyFile", files.length > 0 && filled.length === 0);
	const sources = [];
	for (const file of filled) {
		sources.push(...(await loadFileSources(file)));
	}
	return sources;
}

/**
 * Keeps the sources that contain orders or refunds. Copies of a file are dropped.
 * @param {Source[]} sources - All CSV files.
 * @param {AbortSignal} signal - Stops the import.
 * @returns {Promise<(Source & {layout: object})[]>} Relevant sources with their layout.
 */
async function getRelevantSources(sources, signal) {
	const relevant = new Map();
	for (const source of sources) {
		signal.throwIfAborted();
		const layout = getFileLayout(await loadCsvHeader(source.open));
		if (layout) {
			relevant.set(source.id, { ...source, layout });
		}
	}
	return [...relevant.values()];
}

/**
 * Protects the browser from files that are too large or suspiciously compressed.
 * @param {(Source & {layout: object})[]} sources - Relevant sources.
 */
function validateSources(sources) {
	const totalSize = sources.reduce((sum, { size }) => sum + size, 0);
	const isSuspicious = ({ size, compressedSize }) =>
		size > MIN_SIZE_FOR_RATIO && size > compressedSize * MAX_RATIO;
	validate(
		"noOrders",
		sources.every(({ layout }) => layout.type === "refunds"),
	);
	validate("tooLarge", totalSize > MAX_TOTAL_SIZE || sources.some(isSuspicious));
}

/**
 * Creates a row handler that fills a list of records. The header is not passed to it.
 * @param {object} layout - Layout of the file.
 * @param {{records: object[], skippedRows: number}} target - Receives the records.
 * @returns {(cells: string[], delimiter: string) => void} Row handler.
 */
function getRowHandler(layout, target) {
	return (cells, delimiter) => {
		const record = normalizeRow(cells, layout, delimiter === ";" ? "," : ".");
		if (record) {
			target.records.push(record);
		} else {
			target.skippedRows += 1;
		}
	};
}

/**
 * Reads all records of one file.
 * @param {Source & {layout: object}} source - Relevant source.
 * @param {(size: number) => void} onBytes - Receives the size of every part.
 * @returns {Promise<{records: object[], skippedRows: number}>} Records in file order.
 */
async function loadRecords(source, onBytes) {
	let target;
	const createHandler = () => {
		target = { records: [], skippedRows: 0 };
		return getRowHandler(source.layout, target);
	};
	await loadCsv(source.open, createHandler, onBytes);
	return target;
}

/**
 * Adds the records of a file to the result. Equal rows within one file are kept, because Amazon
 * lists identical items one by one. Rows known from another file are dropped.
 * @param {ImportResult} result - Result so far.
 * @param {{records: object[], skippedRows: number}} file - Records of the next file.
 * @param {string} type - "orders", "digitalRows" or "refunds".
 */
function mergeRecords(result, { records, skippedRows }, type) {
	const known = new Set(result[type].map((record) => JSON.stringify(record)));
	const added =
		known.size > 0 ? records.filter((record) => !known.has(JSON.stringify(record))) : records;
	result[type] = result[type].concat(added);
	result.skippedRows += skippedRows;
	result.duplicateRows += records.length - added.length;
}

/**
 * Creates a handler that reports progress and stops an aborted import.
 * @param {Source[]} sources - Sources to read.
 * @param {{signal: AbortSignal, onProgress: (ratio: number) => void}} options - Import options.
 * @returns {(size: number) => void} Handler for the size of every part.
 */
function getByteHandler(sources, { signal, onProgress }) {
	const total = sources.reduce((sum, { size }) => sum + size, 0);
	let loaded = 0;
	return (size) => {
		signal.throwIfAborted();
		loaded += size;
		onProgress(Math.min(loaded / total, 1));
	};
}

/**
 * Reads orders and refunds from an Amazon export. The files never leave the browser.
 * @param {ExportFile[]} files - ZIP file, order history as CSV or files of a folder.
 * @param {{signal: AbortSignal, onProgress: (ratio: number) => void}} options - Abort signal and
 * progress handler. The first call follows once the relevant files are known.
 * @returns {Promise<ImportResult>} Normalized records.
 */
export async function importFiles(files, options) {
	const sources = await getRelevantSources(await loadSources(files), options.signal);
	validateSources(sources);
	const result = { orders: [], digitalRows: [], refunds: [], skippedRows: 0, duplicateRows: 0 };
	const handleBytes = getByteHandler(sources, options);
	options.onProgress(0);
	for (const source of sources) {
		mergeRecords(result, await loadRecords(source, handleBytes), source.layout.type);
	}
	options.signal.throwIfAborted();
	validate("emptyHistory", result.orders.length + result.digitalRows.length === 0);
	return result;
}
