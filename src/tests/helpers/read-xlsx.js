import { inflateRawSync } from "node:zlib";

const DIRECTORY_START = Buffer.from("PK\x01\x02");
const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

/**
 * Unpacks a ZIP file without the code of the app.
 * @param {Buffer} archive - ZIP file without comments.
 * @returns {Record<string, string>} Text per file path.
 */
export function readZip(archive) {
	const files = {};
	let entry = archive.indexOf(DIRECTORY_START);
	while (archive.readUInt32LE(entry) === DIRECTORY_START.readUInt32LE()) {
		const nameLength = archive.readUInt16LE(entry + 28);
		const start = archive.readUInt32LE(entry + 42) + 30 + nameLength;
		const packed = archive.subarray(start, start + archive.readUInt32LE(entry + 20));
		const name = archive.toString("utf8", entry + 46, entry + 46 + nameLength);
		files[name] = inflateRawSync(packed).toString("utf8");
		entry += 46 + nameLength;
	}
	return files;
}

/**
 * Decodes XML text.
 * @param {string} text - Escaped text.
 * @returns {string} Text.
 */
function decode(text) {
	return text.replace(/&(amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity]);
}

/**
 * Reads the cells of a sheet.
 * @param {string} xml - Sheet.
 * @param {string[]} strings - Texts of the workbook.
 * @returns {Record<string, string|number>[]} One object per row with the column letter as key.
 */
function readRows(xml, strings) {
	return [...xml.matchAll(/<row [^>]*>(.*?)<\/row>/gs)].map(([, row]) => {
		const cells = row.matchAll(/<c r="([A-Z])\d+" s="\d+"( t="s")?><v>(.*?)<\/v><\/c>/g);
		const entries = [...cells].map(([, column, isText, value]) => [
			...[column, isText ? strings[value] : Number(value)],
		]);
		return Object.fromEntries(entries);
	});
}

/**
 * Reads a workbook.
 * @param {File} file - Excel file.
 * @returns {Promise<Map<string, object[]>>} Rows per sheet name.
 */
export async function readXlsx(file) {
	const files = readZip(Buffer.from(await file.arrayBuffer()));
	const texts = files["xl/sharedStrings.xml"].matchAll(/<t [^>]*>(.*?)<\/t>/gs);
	const strings = [...texts].map(([, text]) => decode(text));
	const names = files["xl/workbook.xml"].matchAll(/<sheet name="(.*?)"/g);
	return new Map(
		[...names].map(([, name], index) => [
			...[decode(name), readRows(files[`xl/worksheets/sheet${index + 1}.xml`], strings)],
		]),
	);
}
