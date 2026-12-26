import { getCrc32 } from "./crc32.js";
import { getPauseHandler } from "./pause.js";

const LOCAL_SIGNATURE = 0x04034b50;
const DIRECTORY_SIGNATURE = 0x02014b50;
const END_SIGNATURE = 0x06054b50;
const VERSION = 20;
const DEFLATE = 8;
const FIRST_DOS_DATE = 0x0021;
const ENCODER = new TextEncoder();

/**
 * @typedef {object} ZipFile
 * @property {string} name - Path with ASCII characters.
 * @property {() => Iterable<string>} getParts - Creates the content in parts.
 */

/**
 * Writes numbers in the byte order of ZIP files.
 * @param {2|4} size - Bytes per number.
 * @param {number[]} values - Unsigned numbers.
 * @returns {Uint8Array} Bytes.
 */
function getBytes(size, values) {
	const view = new DataView(new ArrayBuffer(size * values.length));
	const method = size === 2 ? "setUint16" : "setUint32";
	values.forEach((value, index) => view[method](index * size, value, true));
	return new Uint8Array(view.buffer);
}

/**
 * Compresses text parts and lets the browser respond in between.
 * @param {Iterable<string>} parts - Content.
 * @param {WritableStreamDefaultWriter} writer - Input of the compression.
 * @returns {Promise<{checksum: number, size: number}>} Values of the uncompressed content.
 */
async function writeParts(parts, writer) {
	const pause = getPauseHandler();
	let [checksum, size] = [0, 0];
	for (const part of parts) {
		const bytes = ENCODER.encode(part);
		checksum = getCrc32(bytes, checksum);
		size += bytes.length;
		await writer.write(bytes);
		await pause();
	}
	await writer.close();
	return { checksum, size };
}

/**
 * Packs a file.
 * @param {ZipFile} file - File to pack.
 * @returns {Promise<{name: Uint8Array, content: Uint8Array, checksum: number, size: number}>}
 * Packed file.
 */
async function createEntry({ name, getParts }) {
	const { readable, writable } = new CompressionStream("deflate-raw");
	const packed = new Response(readable).arrayBuffer();
	const { checksum, size } = await writeParts(getParts(), writable.getWriter());
	const content = new Uint8Array(await packed);
	return { name: ENCODER.encode(name), content, checksum, size };
}

/**
 * Returns the fields that the header of a file and its directory entry have in common. The date is
 * always the first one that the format allows.
 * @param {object} entry - Packed file.
 * @returns {Uint8Array[]} Fields from "version needed" to "extra length".
 */
function getCommonParts({ name, content, checksum, size }) {
	return [
		getBytes(2, [VERSION, 0, DEFLATE, 0, FIRST_DOS_DATE]),
		getBytes(4, [checksum, content.length, size]),
		getBytes(2, [name.length, 0]),
	];
}

/**
 * Returns the directory entry of a file.
 * @param {object} entry - Packed file.
 * @param {number} position - Start of the file in the archive.
 * @returns {Uint8Array[]} Fields and name.
 */
function getDirectoryParts(entry, position) {
	const start = [getBytes(4, [DIRECTORY_SIGNATURE]), getBytes(2, [VERSION])];
	const attributes = [getBytes(2, [0, 0, 0]), getBytes(4, [0, position])];
	return [...start, ...getCommonParts(entry), ...attributes, entry.name];
}

/**
 * Adds up the size of byte arrays.
 * @param {Uint8Array[]} parts - Byte arrays.
 * @returns {number} Number of bytes.
 */
function getSize(parts) {
	return parts.reduce((sum, { length }) => sum + length, 0);
}

/**
 * Returns the record at the end of the archive.
 * @param {number} count - Number of files.
 * @param {number} size - Size of the directory.
 * @param {number} position - Start of the directory.
 * @returns {Uint8Array[]} Fields.
 */
function getEndParts(count, size, position) {
	return [
		getBytes(4, [END_SIGNATURE]),
		getBytes(2, [0, 0, count, count]),
		getBytes(4, [size, position]),
		getBytes(2, [0]),
	];
}

/**
 * Creates a ZIP archive.
 * @param {ZipFile[]} files - Files. They are created one after the other.
 * @returns {Promise<Uint8Array[]>} Parts of the archive.
 */
export async function createZipParts(files) {
	const [contents, directory] = [[], []];
	let position = 0;
	for (const file of files) {
		const entry = await createEntry(file);
		const signature = getBytes(4, [LOCAL_SIGNATURE]);
		const parts = [signature, ...getCommonParts(entry), entry.name, entry.content];
		directory.push(...getDirectoryParts(entry, position));
		contents.push(...parts);
		position += getSize(parts);
	}
	return [...contents, ...directory, ...getEndParts(files.length, getSize(directory), position)];
}
