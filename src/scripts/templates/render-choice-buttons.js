import { escapeHtml } from "../utils/escape-html.js";

/**
 * Renders toggle buttons that share one selection.
 * @param {{id: string, label: string}[]} choices - Available choices.
 * @param {string} selectedId - Id of the active choice.
 * @param {string} className - Class of each button.
 * @returns {string} HTML of the buttons.
 */
export function renderChoiceButtons(choices, selectedId, className) {
	return choices
		.map(({ id, label }) => {
			const isPressed = id === selectedId;
			return `<button class="${className}" type="button" data-choice="${escapeHtml(id)}" aria-pressed="${isPressed}">${escapeHtml(label)}</button>`;
		})
		.join("");
}
