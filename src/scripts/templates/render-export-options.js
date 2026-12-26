import { escapeHtml } from "../utils/escape-html.js";

const PREVIEW_ROWS = 4;

/**
 * Renders the format cards.
 * @param {{id: string, title: string, text: string}[]} formats - Export formats.
 * @param {string} selectedId - Selected format.
 * @returns {string} HTML labels with radio inputs.
 */
export function renderFormatOptions(formats, selectedId) {
	return formats
		.map(
			({ id, title, text }) => `
			<label class="option_card">
				<input class="option_card__input" name="format" type="radio" value="${id}"${id === selectedId ? " checked" : ""}>
				<span class="option_card__title">${escapeHtml(title)}</span>
				<span class="option_card__text">${escapeHtml(text)}</span>
			</label>`,
		)
		.join("");
}

/**
 * Renders the range pills.
 * @param {{id: string, label: string}[]} ranges - Selectable ranges.
 * @param {string} selectedId - Selected range.
 * @returns {string} HTML labels with radio inputs.
 */
export function renderRangeOptions(ranges, selectedId) {
	return ranges
		.map(({ id, label }) => {
			const checked = id === selectedId ? " checked" : "";
			return `<label class="option_pill"><input class="option_pill__input" name="range" type="radio" value="${escapeHtml(id)}"${checked}>${escapeHtml(label)}</label>`;
		})
		.join("");
}

/**
 * Renders the sheet checkboxes.
 * @param {{id: string, title: string, text: string, isLocked?: boolean}[]} sheets - Sheets.
 * @returns {string} HTML labels with checkboxes.
 */
export function renderSheetOptions(sheets) {
	return sheets
		.map(
			({ id, title, text, isLocked }) => `
			<label class="option_card option_card--check">
				<input class="option_card__input" name="sheet" type="checkbox" value="${id}" checked${isLocked ? " disabled" : ""}>
				<span class="option_card__title">${escapeHtml(title)}</span>
				<span class="option_card__text">${escapeHtml(text)}</span>
			</label>`,
		)
		.join("");
}

/**
 * Renders the column preview with placeholder cells.
 * @param {string[]} columns - Column names.
 * @returns {string} HTML table.
 */
export function renderColumnPreview(columns) {
	const headings = columns
		.map((name) => `<th class="column_preview__heading" scope="col">${escapeHtml(name)}</th>`)
		.join("");
	const cells = '<td class="column_preview__cell"></td>'.repeat(columns.length);
	const rows = `<tr class="column_preview__row">${cells}</tr>`.repeat(PREVIEW_ROWS);
	return `
		<table class="column_preview__table">
			<caption class="u_visually_hidden">Spalten der Exportdatei, ohne Beispieldaten</caption>
			<thead><tr>${headings}</tr></thead>
			<tbody aria-hidden="true">${rows}</tbody>
		</table>`;
}

/**
 * Renders the file summary.
 * @param {{term: string, value: string}[]} entries - Summary rows.
 * @returns {string} HTML description list content.
 */
export function renderExportSummary(entries) {
	return entries
		.map(
			({ term, value }) =>
				`<dt class="export_summary__term">${escapeHtml(term)}</dt><dd class="export_summary__value">${escapeHtml(value)}</dd>`,
		)
		.join("");
}
