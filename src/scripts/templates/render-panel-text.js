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
 * Renders the summary line of a chart that is replaced while the pointer is on a value.
 * @param {string} text - Main statement of the chart.
 * @returns {string} HTML paragraph.
 */
export function renderDetailText(text) {
	const summary = escapeHtml(text);
	return `<p class="panel__text panel__text--detail js_detail_text" data-summary="${summary}">${summary}</p>`;
}

/**
 * Renders a note below a chart.
 * @param {string} text - Note for the user.
 * @returns {string} HTML paragraph.
 */
export function renderPanelText(text) {
	return `<p class="panel__text">${escapeHtml(text)}</p>`;
}
