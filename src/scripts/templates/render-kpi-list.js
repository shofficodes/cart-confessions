import { escapeHtml } from "../utils/escape-html.js";

/**
 * Renders the key figure cards.
 * @param {{label: string, value: string, detail: string}[]} figures - Formatted key figures.
 * @returns {string} HTML list items.
 */
export function renderKpiList(figures) {
	return figures
		.map(
			({ label, value, detail }) => `
			<li class="kpi_card">
				<span class="kpi_card__label">${escapeHtml(label)}</span>
				<span class="kpi_card__value">${escapeHtml(value)}</span>
				<span class="kpi_card__detail">${escapeHtml(detail)}</span>
			</li>`,
		)
		.join("");
}
