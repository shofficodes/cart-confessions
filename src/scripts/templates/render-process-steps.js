import { escapeHtml } from "../utils/escape-html.js";

const STATE_LABELS = { done: "erledigt", active: "läuft", waiting: "wartet" };

/**
 * Renders the work steps of the import.
 * @param {{label: string, state: "done"|"active"|"waiting"}[]} steps - Steps with their state.
 * @returns {string} HTML list items.
 */
export function renderProcessSteps(steps) {
	return steps
		.map(
			({ label, state }) => `
			<li class="process_step is_${state}">
				<svg class="process_step__icon" width="22" height="22" role="img" aria-label="${STATE_LABELS[state]}"><use href="./assets/icons/sprite.svg#step-${state}"></use></svg>
				<span>${escapeHtml(label)}</span>
			</li>`,
		)
		.join("");
}
