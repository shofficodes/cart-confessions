import { escapeHtml } from "../utils/escape-html.js";

const BAR_WIDTH_RATIO = 0.9;
const PERCENT = 100;

/**
 * Renders one bar with an optional value above it.
 * @param {{ratio: number, isSoft: boolean, value: string}} bar - Height from 0 to 1 and look.
 * @param {number} index - Position of the bar.
 * @param {number} count - Number of bars.
 * @returns {string} SVG markup.
 */
function renderBar({ ratio, isSoft, value }, index, count) {
	const slot = PERCENT / count;
	const top = PERCENT - ratio * PERCENT;
	const left = slot * (index + (1 - BAR_WIDTH_RATIO) / 2);
	const modifier = isSoft ? " bar_chart__bar--soft" : "";
	const bar = `<rect class="bar_chart__bar${modifier}" x="${left}%" y="${top}%" width="${slot * BAR_WIDTH_RATIO}%" height="${ratio * PERCENT}%" rx="3"></rect>`;
	const text = `<text class="bar_chart__value" x="${slot * (index + 0.5)}%" y="${top}%" dy="-6">${escapeHtml(value ?? "")}</text>`;
	return value ? bar + text : bar;
}

/**
 * Renders the label row below the bars.
 * @param {{label: string}[]} bars - Bars with their labels.
 * @returns {string} HTML markup.
 */
function renderBarLabels(bars) {
	const labels = bars
		.map(({ label }) => `<span class="bar_chart__label">${escapeHtml(label)}</span>`)
		.join("");
	return `<div class="bar_chart__labels" aria-hidden="true">${labels}</div>`;
}

/**
 * Renders a bar chart with a value axis.
 * @param {{bars: object[], axis: string[], description: string}} chart - Chart data, axis from top.
 * @returns {string} HTML markup.
 */
export function renderBarChart({ bars, axis, description }) {
	const ticks = axis.map((tick) => `<span>${escapeHtml(tick)}</span>`).join("");
	const columns = bars.map((bar, index) => renderBar(bar, index, bars.length)).join("");
	return `
		<div class="bar_chart" role="img" aria-label="${escapeHtml(description)}">
			<div class="bar_chart__axis" aria-hidden="true">${ticks}</div>
			<svg class="bar_chart__plot" aria-hidden="true">
				<line class="bar_chart__grid_line" x1="0" y1="0.5" x2="100%" y2="0.5"></line>
				<line class="bar_chart__grid_line" x1="0" y1="50%" x2="100%" y2="50%"></line>
				${columns}
			</svg>
			${renderBarLabels(bars)}
		</div>`;
}

/**
 * Renders a bar chart without axis, values stand above the bars.
 * @param {{bars: object[], description: string}} chart - Chart data.
 * @returns {string} HTML markup.
 */
export function renderPlainBarChart({ bars, description }) {
	const columns = bars.map((bar, index) => renderBar(bar, index, bars.length)).join("");
	return `
		<div class="bar_chart bar_chart--plain" role="img" aria-label="${escapeHtml(description)}">
			<svg class="bar_chart__plot" aria-hidden="true">${columns}</svg>
			${renderBarLabels(bars)}
		</div>`;
}
