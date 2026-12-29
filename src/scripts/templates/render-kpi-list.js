import { escapeHtml } from "../utils/escape-html.js";

const ICON = `<svg class="kpi_card__icon" width="18" height="18" aria-hidden="true"><use href="./assets/icons/sprite.svg#chevron-right"></use></svg>`;

/**
 * Renders a link or button that covers the whole card.
 * @param {{text: string, href?: string, dialog?: string}} action - Label and target.
 * @returns {string} HTML link or button with an icon.
 */
function renderAction({ text, href, dialog }) {
	const attributes = `class="kpi_card__action" aria-label="${escapeHtml(text)}"`;
	return href
		? `${ICON}<a ${attributes} href="${href}"></a>`
		: `${ICON}<button ${attributes} type="button" data-dialog="${dialog}" aria-haspopup="dialog"></button>`;
}

/**
 * Renders the key figure cards.
 * @param {{label: string, value: string, detail: string, action?: object}[]} figures - Formatted
 * key figures.
 * @returns {string} HTML list items.
 */
export function renderKpiList(figures) {
	return figures
		.map(
			({ label, value, detail, action }) => `
			<li class="kpi_card">
				<span class="kpi_card__label">${escapeHtml(label)}</span>
				<span class="kpi_card__value">${escapeHtml(value)}</span>
				<span class="kpi_card__detail">${escapeHtml(detail)}</span>
				${action ? renderAction(action) : ""}
			</li>`,
		)
		.join("");
}
