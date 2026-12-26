import { escapeHtml } from "../utils/escape-html.js";

/**
 * Renders categories with their value, share and a bar.
 * @param {{label: string, value: string, share: string, ratio: number}[]} items - Categories.
 * @returns {string} HTML list.
 */
export function renderShareList(items) {
	const rows = items
		.map(
			({ label, value, share, ratio }) => `
			<li class="share_list__item">
				<span class="share_list__label">${escapeHtml(label)}</span>
				<span class="share_list__value">${escapeHtml(value)} · ${escapeHtml(share)}</span>
				<svg class="share_list__track" aria-hidden="true"><rect class="share_list__bar" width="${ratio * 100}%" height="100%" rx="5"></rect></svg>
			</li>`,
		)
		.join("");
	return `<ul class="share_list">${rows}</ul>`;
}
