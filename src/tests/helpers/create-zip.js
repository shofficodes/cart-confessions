import { crc32, deflateRawSync } from "node:zlib";

const LOCAL_START = Buffer.from("PK\x03\x04");
const DIRECTORY_START = Buffer.from("PK\x01\x02\x14\x00");

/**
 * Creates the fields shared by the local header and the directory entry.
 * @param {object} file - Prepared file.
 * @returns {Buffer} 26 bytes from "version needed" to "extra length".
 */
function createCommonFields({ name, method, checksum, packed, size, flags }) {
	const fields = Buffer.alloc(26);
	fields.writeUInt16LE(20, 0);
	fields.writeUInt16LE(flags, 2);
	fields.writeUInt16LE(method, 4);
	fields.writeUInt32LE(checksum, 10);
	fields.writeUInt32LE(packed.length, 14);
	fields.writeUInt32LE(size, 18);
	fields.writeUInt16LE(name.length, 22);
	return fields;
}

/**
 * Prepares a file for the archive.
 * @param {{name: string, content: string|Buffer, isStored: boolean}} file - File to pack.
 * @returns {object} Packed file with all header values. Given values win, to create damage.
 */
function createEntry({ name, content, isStored = false, ...overrides }) {
	const data = Buffer.from(content);
	return {
		name: Buffer.from(name),
		method: isStored ? 0 : 8,
		checksum: crc32(data),
		packed: isStored ? data : deflateRawSync(data),
		size: data.length,
		flags: 0,
		...overrides,
	};
}

/**
 * Creates the record at the end of the archive.
 * @param {number} count - Number of files.
 * @param {number} size - Size of the directory.
 * @param {number} offset - Start of the directory.
 * @returns {Buffer} End record.
 */
function createEnd(count, size, offset) {
	const end = Buffer.alloc(22);
	end.write("PK\x05\x06", "latin1");
	end.writeUInt16LE(count, 8);
	end.writeUInt16LE(count, 10);
	end.writeUInt32LE(size, 12);
	end.writeUInt32LE(offset, 16);
	return end;
}

/**
 * Creates a ZIP file.
 * @param {object[]} files - Files with name, content and optional header values.
 * @returns {Buffer} Archive.
 */
export function createZip(files) {
	let content = Buffer.alloc(0);
	let directory = Buffer.alloc(0);
	for (const entry of files.map(createEntry)) {
		const fields = createCommonFields(entry);
		const position = Buffer.alloc(14);
		position.writeUInt32LE(content.length, 10);
		directory = Buffer.concat([directory, DIRECTORY_START, fields, position, entry.name]);
		content = Buffer.concat([content, LOCAL_START, fields, entry.name, entry.packed]);
	}
	const end = createEnd(files.length, directory.length, content.length);
	return Buffer.concat([content, directory, end]);
}
