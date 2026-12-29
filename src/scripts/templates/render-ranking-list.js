import { escapeHtml } from "../utils/escape-html.js";

/**
 * Renders a button that covers the whole entry.
 * @param {string} name - Escaped name of the entry.
 * @param {number} index - Position in the ranking.
 * @returns {string} HTML button.
 */
function renderEntryButton(name, index) {
	return `<button class="ranking_list__button" type="button" data-index="${index}" title="${name}" aria-label="Bestellung anzeigen: ${name}" aria-haspopup="dialog"></button>`;
}

/**
 * Renders a ranking of items or orders.
 * @param {{name: string, value: string, detail: string}[]} entries - Sorted entries.
 * @param {{isExpanded?: boolean, isClickable?: boolean}} [options] - Whether long names use several
 * lines and whether every entry gets a button.
 * @returns {string} HTML list.
 */
export function renderRankingList(entries, { isExpanded = false, isClickable = false } = {}) {
	const rows = entries.map(({ name, value, detail }, index) => {
		const safeName = escapeHtml(name);
		return `
			<li class="ranking_list__item">
				<span class="ranking_list__name" title="${safeName}">${safeName}</span>
				<span class="ranking_list__value">${escapeHtml(value)}</span>
				<span class="ranking_list__detail">${escapeHtml(detail)}</span>
				${isClickable ? renderEntryButton(safeName, index) : ""}
			</li>`;
	});
	const states = `${isExpanded ? " is_expanded" : ""}${isClickable ? " is_clickable" : ""}`;
	return `<ol class="ranking_list${states}">${rows.join("")}</ol>`;
}
