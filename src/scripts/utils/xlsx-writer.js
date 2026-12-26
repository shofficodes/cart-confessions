import { escapeHtml } from "./escape-html.js";
import { renderSheet } from "./xlsx-sheet.js";
import { SharedStrings } from "./xlsx-strings.js";
import { renderStyles } from "./xlsx-styles.js";
import { createZipParts } from "./zip-writer.js";

const DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const FORMATS = "http://schemas.openxmlformats.org";
const PACKAGE = `${FORMATS}/package/2006`;
const RELATIONS = `${FORMATS}/officeDocument/2006/relationships`;
const CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";
const RELATIONS_TYPE = "application/vnd.openxmlformats-package.relationships+xml";
const DEFAULT_TYPES = `<Default Extension="rels" ContentType="${RELATIONS_TYPE}"/><Default Extension="xml" ContentType="application/xml"/>`;

/**
 * Renders the type of a file in the package.
 * @param {string} path - Path below "xl" without extension.
 * @param {string} type - Last part of the content type.
 * @returns {string} XML.
 */
function renderContentType(path, type) {
	return `<Override PartName="/xl/${path}.xml" ContentType="${CONTENT_TYPE}.${type}+xml"/>`;
}

/**
 * Renders the list of file types in the package.
 * @param {number} sheetCount - Number of sheets.
 * @returns {string} XML.
 */
function renderContentTypes(sheetCount) {
	const sheets = Array.from({ length: sheetCount }, (_, index) =>
		renderContentType(`worksheets/sheet${index + 1}`, "worksheet"),
	);
	return [
		`<Types xmlns="${PACKAGE}/content-types">${DEFAULT_TYPES}`,
		renderContentType("workbook", "sheet.main"),
		...sheets,
		renderContentType("styles", "styles"),
		renderContentType("sharedStrings", "sharedStrings"),
		"</Types>",
	].join("");
}

/**
 * Renders the links from one file of the package to others.
 * @param {[string, string][]} targets - Pairs of type and path.
 * @returns {string} XML. The first link gets the id "rId1".
 */
function renderRelations(targets) {
	const links = targets.map(
		([type, path], index) =>
			`<Relationship Id="rId${index + 1}" Type="${RELATIONS}/${type}" Target="${path}"/>`,
	);
	return `<Relationships xmlns="${PACKAGE}/relationships">${links.join("")}</Relationships>`;
}

/**
 * Renders the list of sheets.
 * @param {string[]} names - Names of the sheets.
 * @returns {string} XML.
 */
function renderWorkbook(names) {
	const sheets = names.map(
		(name, index) =>
			`<sheet name="${escapeHtml(name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`,
	);
	return `<workbook xmlns="${FORMATS}/spreadsheetml/2006/main" xmlns:r="${RELATIONS}"><bookViews><workbookView/></bookViews><sheets>${sheets.join("")}</sheets></workbook>`;
}

/**
 * Lists the files that describe the workbook.
 * @param {string[]} names - Names of the sheets.
 * @param {string} currency - Currency code for all amounts.
 * @returns {[string, string][]} Pairs of path and XML.
 */
function getBaseFiles(names, currency) {
	const sheetLinks = names.map((_, index) => ["worksheet", `worksheets/sheet${index + 1}.xml`]);
	const links = [...sheetLinks, ["styles", "styles.xml"], ["sharedStrings", "sharedStrings.xml"]];
	return [
		["[Content_Types].xml", renderContentTypes(names.length)],
		["_rels/.rels", renderRelations([["officeDocument", "xl/workbook.xml"]])],
		["xl/workbook.xml", renderWorkbook(names)],
		["xl/_rels/workbook.xml.rels", renderRelations(links)],
		["xl/styles.xml", renderStyles(currency)],
	];
}

/**
 * Prepares a file for the archive.
 * @param {string} name - Path in the package.
 * @param {() => Iterable<string>} getContent - Creates the XML when the file is written.
 * @returns {import("./zip-writer.js").ZipFile} File with XML declaration.
 */
function getFile(name, getContent) {
	const getParts = function* () {
		yield DECLARATION;
		yield* getContent();
	};
	return { name, getParts };
}

/**
 * Creates an Excel workbook.
 * @param {{name: string, getSheet: () => import("./xlsx-sheet.js").Sheet}[]} sheets - Sheets. Each
 * one is calculated only when it is written, so the browser can respond in between.
 * @param {string} currency - Currency code for all amounts.
 * @returns {Promise<Uint8Array[]>} Parts of the file.
 */
export function createXlsxParts(sheets, currency) {
	const strings = new SharedStrings();
	const names = sheets.map(({ name }) => name);
	const sheetFiles = sheets.map(({ getSheet }, index) =>
		getFile(`xl/worksheets/sheet${index + 1}.xml`, () =>
			renderSheet(getSheet(), strings, index === 0),
		),
	);
	return createZipParts([
		...getBaseFiles(names, currency).map(([path, xml]) => getFile(path, () => [xml])),
		...sheetFiles,
		getFile("xl/sharedStrings.xml", () => strings.render()),
	]);
}
