const STEPS = [1, 1.2, 1.5, 2, 3, 4, 5, 6, 8, 10];
const MIN_TOP = 100;

/**
 * Finds a round upper end for a value axis.
 * @param {number[]} values - Amounts in cents.
 * @returns {number} Amount that is at least as high as every absolute value.
 */
export function getAxisTop(values) {
	const highest = values.reduce((max, value) => Math.max(max, Math.abs(value)), MIN_TOP);
	const magnitude = 10 ** Math.floor(Math.log10(highest));
	return STEPS.map((step) => Math.round(step * magnitude)).find((top) => top >= highest);
}

/**
 * Converts a number to an intensity level.
 * @param {number} value - Number from 0.
 * @param {number} highest - Highest number of the chart.
 * @returns {number} 0 for nothing, 1 to 4 for quarters of the highest number.
 */
export function getLevel(value, highest) {
	return highest === 0 ? 0 : Math.ceil((value / highest) * 4);
}
