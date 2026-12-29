import { escapeHtml } from "../utils/escape-html.js";

/**
 * Renders a ranking of items or orders.
 * @param {{name: string, value: string, detail: string}[]} entries - Sorted entries.
 * @param {boolean} isExpanded - Whether long names use several lines.
 * @returns {string} HTML list.
 */
export function renderRankingList(entries, isExpanded) {
	const rows = entries
		.map(
			({ name, value, detail }) => `
			<li class="ranking_list__item">
				<span class="ranking_list__name" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
				<span class="ranking_list__value">${escapeHtml(value)}</span>
				<span class="ranking_list__detail">${escapeHtml(detail)}</span>
			</li>`,
		)
		.join("");
	const state = isExpanded ? " is_expanded" : "";
	return `<ol class="ranking_list${state}">${rows}</ol>`;
}
