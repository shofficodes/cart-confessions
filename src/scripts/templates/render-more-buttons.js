import { escapeHtml } from "../utils/escape-html.js";

/**
 * Renders a button that changes the length of a list.
 * @param {{action: string, text: string}} button - Action and visible text.
 * @param {string} list - Name of the list.
 * @param {string} title - Title of the list for screen readers.
 * @returns {string} HTML button.
 */
function renderButton({ action, text }, list, title) {
	return `<button class="button button--secondary" type="button" data-list="${list}" data-action="${action}">${escapeHtml(text)}<span class="u_visually_hidden">: ${escapeHtml(title)}</span></button>`;
}

/**
 * Renders the buttons below a list that shows only a part of its entries.
 * @param {{list: string, title: string, buttons: {action: string, text: string}[]}} options -
 * Name and title of the list and the possible actions.
 * @returns {string} HTML group, empty without actions.
 */
export function renderMoreButtons({ list, title, buttons }) {
	if (buttons.length === 0) {
		return "";
	}
	const content = buttons.map((button) => renderButton(button, list, title)).join("");
	return `<div class="panel__actions">${content}</div>`;
}
