const HTML_ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/**
 * Escapes characters with special meaning in HTML.
 * @param {string|number} value - Untrusted text.
 * @returns {string} Safe text for use in templates.
 */
export function escapeHtml(value) {
	return String(value).replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);
}
