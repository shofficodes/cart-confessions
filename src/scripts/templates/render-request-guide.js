import { escapeHtml } from "../utils/escape-html.js";

/**
 * Renders a text and highlights quoted labels.
 * @param {string} text - Plain text.
 * @returns {string} HTML text.
 */
function renderText(text) {
	return escapeHtml(text).replace(/„[^“]*“/g, "<strong>$&</strong>");
}

/**
 * Renders the button that opens the page of Amazon.
 * @param {string} url - Address.
 * @returns {string} HTML link.
 */
function renderLink(url) {
	return `<a class="button button--primary button--large request_guide__link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Seite bei Amazon öffnen<span class="u_visually_hidden"> (öffnet einen neuen Tab)</span></a>`;
}

/**
 * Renders another way to the same page, closed at first.
 * @param {string[]} actions - One action per entry.
 * @returns {string} HTML details.
 */
function renderDetour(actions) {
	const items = actions.map((action) => `<li>${renderText(action)}</li>`).join("");
	return `<details class="request_guide__detour"><summary>Der Knopf klappt nicht? So findest du die Seite selbst</summary><ol>${items}</ol></details>`;
}

/**
 * Renders one step.
 * @param {{title: string, text: string, hint?: string, link?: string, detour?: string[]}} step -
 * Step.
 * @returns {string} HTML list item.
 */
function renderStep({ title, text, hint, link, detour }) {
	return `
			<li class="numbered_list__item">
				<h3 class="numbered_list__title">${escapeHtml(title)}</h3>
				<p class="numbered_list__text">${renderText(text)}</p>
				${link ? renderLink(link) : ""}
				${hint ? `<p class="request_guide__hint">${renderText(hint)}</p>` : ""}
				${detour ? renderDetour(detour) : ""}
			</li>`;
}

/**
 * Renders the steps of the instructions.
 * @param {object[]} steps - Steps.
 * @returns {string} HTML list.
 */
export function renderRequestSteps(steps) {
	return `<ol class="numbered_list">${steps.map(renderStep).join("")}</ol>`;
}
