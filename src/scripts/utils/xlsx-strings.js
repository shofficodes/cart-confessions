import { escapeHtml } from "./escape-html.js";

const MAX_TEXT_LENGTH = 32767;
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;
const ESCAPE_LIKE = /_(?=x[0-9A-Fa-f]{4}_)/g;
const STRINGS_PER_PART = 1000;
const NAMESPACE = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";

/**
 * Prepares a text for a cell. Characters that XML forbids would make the file unreadable, and Excel
 * reads parts such as "_x0041_" as an encoded character.
 * @param {string} text - Untrusted text.
 * @returns {string} Escaped text with at most as many characters as a cell can hold.
 */
function getCellText(text) {
	const cleaned = text.replace(CONTROL_CHARACTERS, "").slice(0, MAX_TEXT_LENGTH);
	return escapeHtml(cleaned.replace(ESCAPE_LIKE, "_x005F_"));
}

/** Collects the texts of a workbook. Every text is stored once and cells refer to its position. */
export class SharedStrings {
	#positions = new Map();

	/**
	 * Returns the position of a text and adds it if it is new.
	 * @param {string} text - Text of a cell.
	 * @returns {number} Position.
	 */
	getPosition(text) {
		const position = this.#positions.get(text) ?? this.#positions.size;
		this.#positions.set(text, position);
		return position;
	}

	/**
	 * Renders the list of all texts.
	 * @yields {string} Next part of the XML.
	 */
	*render() {
		const texts = [...this.#positions.keys()];
		yield `<sst xmlns="${NAMESPACE}" uniqueCount="${texts.length}">`;
		for (let start = 0; start < texts.length; start += STRINGS_PER_PART) {
			yield texts
				.slice(start, start + STRINGS_PER_PART)
				.map((text) => `<si><t xml:space="preserve">${getCellText(text)}</t></si>`)
				.join("");
		}
		yield "</sst>";
	}
}
