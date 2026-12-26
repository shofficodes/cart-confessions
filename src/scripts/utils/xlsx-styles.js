const NAMESPACE = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const CURRENCY_SYMBOLS = { EUR: "€", GBP: "£", USD: "$" };
const FIRST_FORMAT_ID = 164;
const FORMAT_NAMES = ["date", "month", "money", "count", "percent", "year"];

const FONTS = [
	'<sz val="11"/><name val="Calibri"/><family val="2"/>',
	'<b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/>',
	'<b/><sz val="11"/><name val="Calibri"/><family val="2"/>',
	'<b/><sz val="16"/><color rgb="FF1D4ED8"/><name val="Calibri"/><family val="2"/>',
];

const FILLS = [
	'<patternFill patternType="none"/>',
	'<patternFill patternType="gray125"/>',
	'<patternFill patternType="solid"><fgColor rgb="FF1D4ED8"/></patternFill>',
];

const BORDERS = [
	"<left/><right/><top/><bottom/><diagonal/>",
	'<left/><right/><top style="thin"><color auto="1"/></top><bottom/><diagonal/>',
];

const [NORMAL_FONT, HEADER_FONT, BOLD_FONT, TITLE_FONT] = FONTS.keys();
const LEFT = 'horizontal="left" indent="1"';
const HEADER = { font: HEADER_FONT, fill: 2 };
const TOTAL = { font: BOLD_FONT, border: 1 };

/** Cell styles. The position in this list is the number that the cells refer to. */
const STYLES = {
	text: { align: LEFT },
	formulaLike: { align: LEFT, isQuoted: true },
	date: { format: "date", align: LEFT },
	month: { format: "month", align: LEFT },
	money: { format: "money" },
	count: { format: "count" },
	percent: { format: "percent" },
	year: { format: "year", align: LEFT },
	header: { ...HEADER, align: `${LEFT} vertical="center"` },
	numberHeader: { ...HEADER, align: 'horizontal="right" vertical="center"' },
	title: { font: TITLE_FONT, align: LEFT },
	section: { font: BOLD_FONT, align: LEFT },
	total: { ...TOTAL, align: LEFT },
	moneyTotal: { ...TOTAL, format: "money" },
};

/** Number of each cell style. */
export const STYLE_IDS = Object.fromEntries(Object.keys(STYLES).map((name, id) => [name, id]));

/**
 * Returns the number format of amounts. The currency code comes from the imported file, so only
 * regular codes become part of the format.
 * @param {string} currency - Currency code.
 * @returns {string} Format such as "#,##0.00 €", escaped for XML.
 */
function getMoneyFormat(currency) {
	const symbol = CURRENCY_SYMBOLS[currency] ?? (/^[A-Z]{3}$/.test(currency) ? currency : "");
	return symbol ? `#,##0.00\\ &quot;${symbol}&quot;` : "#,##0.00";
}

/**
 * Renders a list element.
 * @param {string} name - Name of the list.
 * @param {string} child - Name of the entries.
 * @param {string[]} contents - Content of every entry.
 * @returns {string} XML.
 */
function renderList(name, child, contents) {
	const entries = contents.map((content) => `<${child}>${content}</${child}>`).join("");
	return `<${name} count="${contents.length}">${entries}</${name}>`;
}

/**
 * Renders a cell style.
 * @param {object} style - Entry of STYLES.
 * @returns {string} XML.
 */
function renderStyle({ font = NORMAL_FONT, fill = 0, border = 0, format, align, isQuoted }) {
	const formatId = format ? FIRST_FORMAT_ID + FORMAT_NAMES.indexOf(format) : 0;
	const ids = `numFmtId="${formatId}" fontId="${font}" fillId="${fill}" borderId="${border}"`;
	const flags = [
		...[format && "applyNumberFormat", font && "applyFont", fill && "applyFill"],
		...[border && "applyBorder", align && "applyAlignment", isQuoted && "quotePrefix"],
	];
	const attributes = flags.filter(Boolean).map((flag) => ` ${flag}="1"`);
	const alignment = align ? `<alignment ${align}/>` : "";
	return `<xf ${ids} xfId="0"${attributes.join("")}>${alignment}</xf>`;
}

/**
 * Renders the number formats.
 * @param {string} currency - Currency code.
 * @returns {string} XML.
 */
function renderFormats(currency) {
	const codes = {
		date: "dd\\.mm\\.yyyy",
		month: "[$-407]mmmm\\ yyyy",
		money: getMoneyFormat(currency),
		count: "#,##0",
		percent: "0.0%",
		year: "0",
	};
	const formats = FORMAT_NAMES.map(
		(name, index) => `<numFmt numFmtId="${FIRST_FORMAT_ID + index}" formatCode="${codes[name]}"/>`,
	);
	return `<numFmts count="${formats.length}">${formats.join("")}</numFmts>`;
}

/**
 * Renders the style sheet of a workbook.
 * @param {string} currency - Currency code for all amounts.
 * @returns {string} XML.
 */
export function renderStyles(currency) {
	const styles = Object.values(STYLES);
	return [
		`<styleSheet xmlns="${NAMESPACE}">${renderFormats(currency)}`,
		renderList("fonts", "font", FONTS),
		renderList("fills", "fill", FILLS),
		renderList("borders", "border", BORDERS),
		'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>',
		`<cellXfs count="${styles.length}">${styles.map(renderStyle).join("")}</cellXfs>`,
		'<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>',
		"</styleSheet>",
	].join("");
}
