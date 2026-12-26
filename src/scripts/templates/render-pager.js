import { escapeHtml } from "../utils/escape-html.js";

/**
 * Renders an arrow button of the pager.
 * @param {string} direction - Either "previous" or "next".
 * @param {string} label - Accessible name.
 * @param {string} icon - Symbol id in the icon sprite.
 * @returns {string} HTML button.
 */
function renderArrow(direction, label, icon) {
	return `<button class="pager__button" type="button" data-direction="${direction}" aria-label="${label}"><svg width="20" height="20" aria-hidden="true"><use href="./assets/icons/sprite.svg#${icon}"></use></svg></button>`;
}

/**
 * Renders the pane navigation for landscape phones.
 * @param {string[]} labels - Names of the panes.
 * @returns {string} HTML buttons.
 */
export function renderPager(labels) {
	const tabs = labels
		.map(
			(label, index) =>
				`<button class="pager__tab" type="button" data-pane-index="${index}">${escapeHtml(label)}</button>`,
		)
		.join("");
	const previous = renderArrow("previous", "Vorheriger Bildschirm", "chevron-left");
	const next = renderArrow("next", "Nächster Bildschirm", "chevron-right");
	return previous + tabs + next;
}
