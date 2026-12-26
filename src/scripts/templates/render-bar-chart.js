import { escapeHtml } from "../utils/escape-html.js";

const BAR_WIDTH_RATIO = 0.9;
const MAX_BAR_WIDTH = 12;
const PERCENT = 100;
const NO_BREAK_SPACE = "\u00a0";

/**
 * Renders one bar. Negative bars hang below the zero line.
 * @param {{ratio: number, isSoft: boolean}} bar - Height from -1 to 1 and look.
 * @param {number} center - Horizontal position in percent.
 * @param {{slot: number, zero: number}} plot - Width per bar and zero line, both in percent.
 * @returns {string} SVG markup.
 */
function renderBar({ ratio, isSoft }, center, { slot, zero }) {
	const width = Math.min(slot * BAR_WIDTH_RATIO, MAX_BAR_WIDTH);
	const height = Math.abs(ratio) * zero;
	const top = ratio > 0 ? zero - height : zero;
	const modifier = isSoft ? " bar_chart__bar--soft" : "";
	return `<rect class="bar_chart__bar${modifier}" x="${center - width / 2}%" y="${top}%" width="${width}%" height="${height}%" rx="3"></rect>`;
}

/**
 * Renders the value above a bar. The currency is a separate element, small screens hide it.
 * @param {string} value - Text such as "412 €".
 * @param {number} center - Horizontal position in percent.
 * @param {number} top - Upper end of the bar in percent.
 * @returns {string} SVG markup.
 */
function renderValue(value, center, top) {
	const [amount, unit = ""] = value.split(NO_BREAK_SPACE);
	const suffix = `<tspan class="bar_chart__unit">${NO_BREAK_SPACE}${escapeHtml(unit)}</tspan>`;
	return `<text class="bar_chart__value" x="${center}%" y="${top}%" dy="-6">${escapeHtml(amount)}${suffix}</text>`;
}

/**
 * Renders a bar with its value or with a target that offers details.
 * @param {{ratio: number, value: string, detail: string}} bar - Bar with optional texts.
 * @param {number} index - Position of the bar.
 * @param {{slot: number, zero: number}} plot - Width per bar and zero line, both in percent.
 * @returns {string} SVG markup.
 */
function renderColumn(bar, index, plot) {
	const center = plot.slot * (index + 0.5);
	const top = plot.zero - Math.max(0, bar.ratio) * plot.zero;
	const value = bar.value ? renderValue(bar.value, center, top) : "";
	const target = bar.detail
		? `<rect class="bar_chart__target" x="${plot.slot * index}%" y="0" width="${plot.slot}%" height="100%" data-detail="${escapeHtml(bar.detail)}"></rect>`
		: "";
	return renderBar(bar, center, plot) + value + target;
}

/**
 * Renders the plot with the labels below.
 * @param {object[]} bars - Bars with their labels.
 * @param {string} grid - SVG markup behind the bars.
 * @returns {string} HTML markup.
 */
function renderPlot(bars, grid) {
	const hasNegative = bars.some(({ ratio }) => ratio < 0);
	const plot = { slot: PERCENT / bars.length, zero: hasNegative ? PERCENT / 2 : PERCENT };
	const columns = bars.map((bar, index) => renderColumn(bar, index, plot)).join("");
	const labels = bars
		.map(({ label }) => `<span class="bar_chart__label">${escapeHtml(label)}</span>`)
		.join("");
	return `
		<svg class="bar_chart__plot" aria-hidden="true">${grid}${columns}</svg>
		<div class="bar_chart__labels" aria-hidden="true">${labels}</div>`;
}

/**
 * Renders a bar chart with a value axis. Long charts scroll sideways.
 * @param {{bars: object[], axis: string[], description: string}} chart - Chart data, axis from top.
 * @returns {string} HTML markup.
 */
export function renderBarChart({ bars, axis, description }) {
	const ticks = axis.map((tick) => `<span>${escapeHtml(tick)}</span>`).join("");
	const grid = `
		<line class="bar_chart__grid_line" x1="0" y1="0.5" x2="100%" y2="0.5"></line>
		<line class="bar_chart__grid_line" x1="0" y1="50%" x2="100%" y2="50%"></line>`;
	return `
		<div class="bar_chart js_chart_scroller" role="img" aria-label="${escapeHtml(description)}">
			<div class="bar_chart__axis" aria-hidden="true">${ticks}</div>
			${renderPlot(bars, grid)}
		</div>`;
}

/**
 * Renders a bar chart without axis, values stand above the bars.
 * @param {{bars: object[], description: string}} chart - Chart data.
 * @returns {string} HTML markup.
 */
export function renderPlainBarChart({ bars, description }) {
	return `
		<div class="bar_chart bar_chart--plain" role="img" aria-label="${escapeHtml(description)}">
			${renderPlot(bars, "")}
		</div>`;
}
