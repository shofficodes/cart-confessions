import { escapeHtml } from "../utils/escape-html.js";
import { renderRankingList } from "./render-ranking-list.js";

/**
 * Renders the calculation below the items.
 * @param {{label: string, value: string}[]} sums - Formatted sums, the result last.
 * @returns {string} HTML description list.
 */
function renderSums(sums) {
	const rows = sums
		.map(
			({ label, value }) => `
			<div class="order_dialog__sum">
				<dt>${escapeHtml(label)}</dt>
				<dd>${escapeHtml(value)}</dd>
			</div>`,
		)
		.join("");
	return `<dl class="order_dialog__sums">${rows}</dl>`;
}

/**
 * Renders the items and sums of an order.
 * @param {{summary: string, entries: object[], sums: object[]}} order - Formatted order.
 * @returns {string} HTML content of the dialog.
 */
export function renderOrder({ summary, entries, sums }) {
	return [
		`<p class="dialog__text">${escapeHtml(summary)}</p>`,
		renderRankingList(entries, { isExpanded: true }),
		renderSums(sums),
	].join("");
}
