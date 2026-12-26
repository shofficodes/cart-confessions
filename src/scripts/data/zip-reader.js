import { getCrc32 } from "../utils/crc32.js";
import { ImportError } from "../utils/import-error.js";

const SIGNATURE = {
	localFile: 0x04034b50,
	directoryEntry: 0x02014b50,
	directoryEnd: 0x06054b50,
	zip64Locator: 0x07064b50,
	zip64End: 0x06064b50,
};
const HEADER_SIZE = { localFile: 30, directoryEntry: 46, directoryEnd: 22, zip64Locator: 20 };
const ZIP64_END_SIZE = 56;
const MAX_COMMENT_SIZE = 0xffff;
const MAX_UINT16 = 0xffff;
const MAX_UINT32 = 0xffffffff;
const MAX_DIRECTORY_SIZE = 32 * 1024 * 1024;
const ZIP64_FIELD = 1;
const METHOD = { stored: 0, deflated: 8 };

/**
 * Reads a part of the file.
 * @param {Blob} file - ZIP file.
 * @param {number} start - First byte.
 * @param {number} length - Number of bytes.
 * @returns {Promise<DataView>} The requested bytes.
 */
async function loadView(file, start, length) {
	if (start < 0 || start + length > file.size) {
		throw new ImportError("damagedZip");
	}
	return new DataView(await file.slice(start, start + length).arrayBuffer());
}

/**
 * Checks a signature.
 * @param {DataView} view - Bytes to check.
 * @param {number} position - Start of the record.
 * @param {number} signature - Expected value.
 */
function validateSignature(view, position, signature) {
	const isInside = position + 4 <= view.byteLength;
	if (!isInside || view.getUint32(position, true) !== signature) {
		throw new ImportError("damagedZip");
	}
}

/**
 * Finds the record at the end of the file.
 * @param {DataView} view - Last bytes of the file.
 * @returns {number} Position of the record.
 */
function getEndPosition(view) {
	for (let index = view.byteLength - HEADER_SIZE.directoryEnd; index >= 0; index -= 1) {
		if (view.getUint32(index, true) === SIGNATURE.directoryEnd) {
			return index;
		}
	}
	throw new ImportError("damagedZip");
}

/**
 * Reads the position of the directory in ZIP files above 4 GB.
 * @param {Blob} file - ZIP file.
 * @param {number} endPosition - Position of the regular end record.
 * @returns {Promise<{count: number, size: number, offset: number}>} Directory position.
 */
async function loadZip64Directory(file, endPosition) {
	const start = endPosition - HEADER_SIZE.zip64Locator;
	const locator = await loadView(file, start, HEADER_SIZE.zip64Locator);
	validateSignature(locator, 0, SIGNATURE.zip64Locator);
	const end = await loadView(file, Number(locator.getBigUint64(8, true)), ZIP64_END_SIZE);
	validateSignature(end, 0, SIGNATURE.zip64End);
	const [count, size, offset] = [32, 40, 48].map((at) => Number(end.getBigUint64(at, true)));
	return { count, size, offset };
}

/**
 * Reads the position of the directory.
 * @param {Blob} file - ZIP file.
 * @returns {Promise<{count: number, size: number, offset: number}>} Directory position.
 */
async function loadDirectoryPosition(file) {
	const tailSize = Math.min(file.size, HEADER_SIZE.directoryEnd + MAX_COMMENT_SIZE);
	const tail = await loadView(file, file.size - tailSize, tailSize);
	const position = getEndPosition(tail);
	const count = tail.getUint16(position + 10, true);
	const size = tail.getUint32(position + 12, true);
	const offset = tail.getUint32(position + 16, true);
	if (count === MAX_UINT16 || size === MAX_UINT32 || offset === MAX_UINT32) {
		return loadZip64Directory(file, file.size - tailSize + position);
	}
	return { count, size, offset };
}

/**
 * Finds the ZIP64 values of a directory entry.
 * @param {DataView} view - Directory.
 * @param {number} start - Start of the extra fields.
 * @param {number} end - End of the extra fields.
 * @returns {number[]} 64 bit values in file order, empty if there are none.
 */
function getZip64Values(view, start, end) {
	let position = start;
	while (position + 4 <= end) {
		const size = view.getUint16(position + 2, true);
		if (view.getUint16(position, true) === ZIP64_FIELD) {
			const count = Math.floor(Math.min(size, end - position - 4) / 8);
			const offsets = Array.from({ length: count }, (_, index) => position + 4 + index * 8);
			return offsets.map((offset) => Number(view.getBigUint64(offset, true)));
		}
		position += 4 + size;
	}
	return [];
}

/**
 * Reads sizes and offset of an entry. Saturated values are stored as ZIP64 values.
 * @param {DataView} view - Directory.
 * @param {number} position - Start of the entry.
 * @param {number[]} zip64Values - Values from the extra fields.
 * @returns {{size: number, compressedSize: number, offset: number}} Position data.
 */
function getEntryPosition(view, position, zip64Values) {
	const [size, compressedSize, offset] = [24, 20, 42].map((at) => {
		const value = view.getUint32(position + at, true);
		return value === MAX_UINT32 ? (zip64Values.shift() ?? value) : value;
	});
	return { size, compressedSize, offset };
}

/**
 * Reads one entry of the directory.
 * @param {DataView} view - Directory.
 * @param {number} position - Start of the entry.
 * @returns {{entry: object, next: number}} Entry and start of the next one.
 */
function parseEntry(view, position) {
	validateSignature(view, position, SIGNATURE.directoryEntry);
	const nameStart = position + HEADER_SIZE.directoryEntry;
	const nameEnd = nameStart + view.getUint16(position + 28, true);
	const extraEnd = nameEnd + view.getUint16(position + 30, true);
	const entry = {
		name: new TextDecoder().decode(view.buffer.slice(nameStart, nameEnd)),
		isEncrypted: (view.getUint16(position + 8, true) & 1) === 1,
		method: view.getUint16(position + 10, true),
		checksum: view.getUint32(position + 16, true),
		...getEntryPosition(view, position, getZip64Values(view, nameEnd, extraEnd)),
	};
	return { entry, next: extraEnd + view.getUint16(position + 32, true) };
}

/**
 * Reads the list of files in a ZIP file. The content stays on the disk.
 * @param {Blob} file - ZIP file.
 * @returns {Promise<object[]>} Entries with name, sizes, method, checksum and offset.
 */
export async function loadZipEntries(file) {
	const { count, size, offset } = await loadDirectoryPosition(file);
	if (size > MAX_DIRECTORY_SIZE) {
		throw new ImportError("tooLarge");
	}
	const view = await loadView(file, offset, size);
	const entries = [];
	for (let position = 0; entries.length < count;) {
		const { entry, next } = parseEntry(view, position);
		entries.push(entry);
		position = next;
	}
	return entries;
}

/** Compares unpacked data with the values of the directory. */
class IntegrityCheck {
	#size = 0;
	#checksum = 0;

	/**
	 * @param {{size: number, checksum: number}} entry - Expected values.
	 */
	constructor(entry) {
		this.entry = entry;
	}

	/**
	 * Passes data on, but never more than announced.
	 * @param {Uint8Array} chunk - Unpacked data.
	 * @param {TransformStreamDefaultController} controller - Receives the data.
	 */
	transform(chunk, controller) {
		this.#size += chunk.byteLength;
		this.#checksum = getCrc32(chunk, this.#checksum);
		if (this.#size > this.entry.size) {
			throw new ImportError("damagedZip");
		}
		controller.enqueue(chunk);
	}

	/** Checks size and checksum at the end of the data. */
	flush() {
		if (this.#size !== this.entry.size || this.#checksum !== this.entry.checksum) {
			throw new ImportError("damagedZip");
		}
	}
}

/**
 * Finds the packed content of an entry.
 * @param {Blob} file - ZIP file.
 * @param {{offset: number, compressedSize: number}} entry - Directory entry.
 * @returns {Promise<Blob>} Packed content.
 */
async function loadPackedContent(file, { offset, compressedSize }) {
	const header = await loadView(file, offset, HEADER_SIZE.localFile);
	validateSignature(header, 0, SIGNATURE.localFile);
	const nameSize = header.getUint16(26, true);
	const extraSize = header.getUint16(28, true);
	const start = offset + HEADER_SIZE.localFile + nameSize + extraSize;
	return file.slice(start, start + compressedSize);
}

/**
 * Opens one file of the ZIP. Data is read and unpacked in small parts.
 * @param {Blob} file - ZIP file.
 * @param {object} entry - Entry from loadZipEntries.
 * @returns {Promise<ReadableStream<Uint8Array>>} Unpacked content.
 */
export async function loadZipEntryStream(file, entry) {
	const isStored = entry.method === METHOD.stored;
	if (!isStored && entry.method !== METHOD.deflated) {
		throw new ImportError("unsupportedZip");
	}
	const packed = (await loadPackedContent(file, entry)).stream();
	const content = isStored ? packed : packed.pipeThrough(new DecompressionStream("deflate-raw"));
	return content.pipeThrough(new TransformStream(new IntegrityCheck(entry)));
}
