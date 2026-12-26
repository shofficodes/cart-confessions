import { escapeHtml } from "../utils/escape-html.js";

const WIDTH = 600;
const HEIGHT = 180;
const BASE_LINE = 179;
const PLOT_HEIGHT = 170;

/**
 * Converts ratios to SVG points.
 * @param {number[]} ratios - Values from 0 to 1.
 * @returns {string} Points attribute.
 */
function getPoints(ratios) {
	const step = WIDTH / Math.max(1, ratios.length - 1);
	return ratios
		.map((ratio, index) => {
			const x = (index * step).toFixed(1);
			const y = (BASE_LINE - ratio * PLOT_HEIGHT).toFixed(1);
			return `${x},${y}`;
		})
		.join(" ");
}

/**
 * Renders a filled line chart.
 * @param {{ratios: number[], labels: string[], description: string}} chart - Chart data.
 * @returns {string} HTML markup.
 */
export function renderLineChart({ ratios, labels, description }) {
	const points = getPoints(ratios);
	const ticks = labels.map((label) => `<span>${escapeHtml(label)}</span>`).join("");
	return `
		<div class="line_chart" role="img" aria-label="${escapeHtml(description)}">
			<svg class="line_chart__plot" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="none" aria-hidden="true">
				<line class="line_chart__base" x1="0" y1="${BASE_LINE}" x2="${WIDTH}" y2="${BASE_LINE}"></line>
				<line class="line_chart__grid_line" x1="0" y1="${HEIGHT / 2}" x2="${WIDTH}" y2="${HEIGHT / 2}"></line>
				<polygon class="line_chart__area" points="0,${BASE_LINE} ${points} ${WIDTH},${BASE_LINE}"></polygon>
				<polyline class="line_chart__line" points="${points}"></polyline>
			</svg>
			<div class="line_chart__labels" aria-hidden="true">${ticks}</div>
		</div>`;
}
