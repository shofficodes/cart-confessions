import { escapeHtml } from "../utils/escape-html.js";

/**
 * Renders one table row. The first cell names the row.
 * @param {string[]} cells - Formatted values.
 * @returns {string} HTML row.
 */
function renderRow([name, ...values]) {
	const cells = values.map((value) => `<td>${escapeHtml(value)}</td>`).join("");
	return `<tr><th scope="row">${escapeHtml(name)}</th>${cells}</tr>`;
}

/**
 * Renders a table with an invisible caption.
 * @param {{caption: string, columns: string[], rows: string[][]}} table - Formatted values.
 * @returns {string} HTML table.
 */
export function renderTable({ caption, columns, rows }) {
	const heads = columns.map((name) => `<th scope="col">${escapeHtml(name)}</th>`).join("");
	return `<table class="data_table__table">
					<caption class="u_visually_hidden">${escapeHtml(caption)}</caption>
					<thead><tr>${heads}</tr></thead><tbody>${rows.map(renderRow).join("")}</tbody>
				</table>`;
}

/**
 * Renders the exact values of a chart as a table that can be opened.
 * @param {{caption: string, columns: string[], rows: string[][]}} table - Formatted values.
 * @returns {string} HTML markup.
 */
export function renderDataTable(table) {
	return `
		<details class="data_table"><summary class="data_table__toggle">Als Tabelle anzeigen</summary>
			<div class="data_table__scroller" role="region" aria-label="Tabelle: ${escapeHtml(table.caption)}" tabindex="0">
				${renderTable(table)}
			</div>
		</details>`;
}
