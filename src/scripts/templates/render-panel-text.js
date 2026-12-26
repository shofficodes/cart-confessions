import { escapeHtml } from "../utils/escape-html.js";

/**
 * Renders the note of a panel without data.
 * @param {string} text - Note for the user.
 * @returns {string} HTML paragraph.
 */
export function renderEmptyPanel(text) {
	return `<p class="panel__empty">${escapeHtml(text)}</p>`;
}

/**
 * Renders the summary line of a chart.
 * @param {string} text - Main statement of the chart.
 * @returns {string} HTML paragraph.
 */
export function renderPanelText(text) {
	return `<p class="panel__text">${escapeHtml(text)}</p>`;
}
