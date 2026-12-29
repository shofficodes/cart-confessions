import { escapeHtml } from "../utils/escape-html.js";

/**
 * @typedef {object} RankingEntry
 * @property {string} name - Product name.
 * @property {string} value - Formatted value.
 * @property {string} detail - Second line.
 * @property {string} [orderId] - Order that a click on the entry opens.
 * @property {string} [currency] - Currency of this order.
 */

/**
 * Renders a button that covers the whole entry.
 * @param {RankingEntry} entry - Entry with an order.
 * @returns {string} HTML button.
 */
function renderOrderButton({ name, orderId, currency }) {
	const label = escapeHtml(name);
	return `<button class="ranking_list__button" type="button" data-order="${escapeHtml(orderId)}" data-currency="${escapeHtml(currency)}" title="${label}" aria-label="Bestellung anzeigen: ${label}" aria-haspopup="dialog"></button>`;
}

/**
 * Renders one entry.
 * @param {RankingEntry} entry - Entry.
 * @returns {string} HTML list item.
 */
function renderEntry(entry) {
	const name = escapeHtml(entry.name);
	const modifier = entry.orderId ? " ranking_list__item--clickable" : "";
	return `
			<li class="ranking_list__item${modifier}">
				<span class="ranking_list__name" title="${name}">${name}</span>
				<span class="ranking_list__value">${escapeHtml(entry.value)}</span>
				<span class="ranking_list__detail">${escapeHtml(entry.detail)}</span>
				${entry.orderId ? renderOrderButton(entry) : ""}
			</li>`;
}

/**
 * Renders a ranking of items or orders.
 * @param {RankingEntry[]} entries - Sorted entries.
 * @param {boolean} isExpanded - Whether long names use several lines.
 * @returns {string} HTML list.
 */
export function renderRankingList(entries, isExpanded) {
	const state = isExpanded ? " is_expanded" : "";
	return `<ol class="ranking_list${state}">${entries.map(renderEntry).join("")}</ol>`;
}
