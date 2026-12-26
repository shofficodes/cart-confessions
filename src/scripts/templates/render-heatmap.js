import { escapeHtml } from "../utils/escape-html.js";

const HOURS_PER_DAY = 24;
const LABEL_STEP = 6;
const LEVELS = [0, 1, 2, 3, 4];

/**
 * Renders one weekday row.
 * @param {{day: string, cells: {level: number, detail: string}[]}} row - Weekday
 * with intensity levels from 0 to 4 and a text for each cell.
 * @returns {string} HTML markup.
 */
function renderRow({ day, cells }) {
	const spans = cells
		.map(
			({ level, detail }) =>
				`<span class="heatmap__cell heatmap__cell--level_${Number(level)}" data-detail="${escapeHtml(detail)}"></span>`,
		)
		.join("");
	return `<div class="heatmap__row"><span class="heatmap__day">${escapeHtml(day)}</span>${spans}</div>`;
}

/**
 * Renders the hour labels below the cells.
 * @param {number} columnCount - Number of time columns.
 * @returns {string} HTML markup.
 */
function renderHours(columnCount) {
	const step = HOURS_PER_DAY / columnCount;
	const hours = Array.from({ length: columnCount }, (_, index) => index * step)
		.map((hour) => `<span class="heatmap__hour">${hour % LABEL_STEP === 0 ? hour : ""}</span>`)
		.join("");
	return `<div class="heatmap__row"><span class="heatmap__day"></span>${hours}</div>`;
}

/**
 * Renders a heatmap of weekdays and hours.
 * @param {{day: string, cells: object[]}[]} rows - Seven weekday rows.
 * @param {string} modifier - Either "detailed" or "compact" (small screens).
 * @param {string} description - Text alternative.
 * @returns {string} HTML markup.
 */
export function renderHeatmap(rows, modifier, description) {
	return `
		<div class="heatmap heatmap--${modifier}" role="img" aria-label="${escapeHtml(description)}">
			${rows.map(renderRow).join("")}
			${renderHours(rows[0].cells.length)}
		</div>`;
}

/**
 * Renders the color legend of the heatmap.
 * @returns {string} HTML markup.
 */
export function renderHeatmapLegend() {
	const swatches = LEVELS.map(
		(level) => `<span class="heatmap_legend__swatch heatmap__cell--level_${level}"></span>`,
	).join("");
	return `<div class="heatmap_legend" aria-hidden="true"><span>wenig</span>${swatches}<span>viel</span></div>`;
}
