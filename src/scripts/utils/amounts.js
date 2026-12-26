/**
 * Adds up a field.
 * @param {object[]} records - Records.
 * @param {string} field - Name of a field with integers.
 * @returns {number} Sum.
 */
export function getSum(records, field) {
	return records.reduce((sum, record) => sum + record[field], 0);
}

/**
 * Splits an amount by weight without losing a cent.
 * @param {number} amount - Integer amount.
 * @param {number[]} weights - Weights from 0. Without any weight the first part gets everything.
 * @returns {number[]} Integer parts whose sum is the amount.
 */
export function getShares(amount, weights) {
	const total = weights.reduce((sum, weight) => sum + weight, 0);
	let assigned = 0;
	let passedWeight = 0;
	return weights.map((weight, index) => {
		passedWeight += total === 0 ? Number(index === 0) : weight;
		const next = Math.round((amount * passedWeight) / (total || 1));
		const share = next - assigned;
		assigned = next;
		return share;
	});
}

/**
 * Returns the middle value.
 * @param {number[]} values - Integer amounts.
 * @returns {number} Median, 0 for an empty list.
 */
export function getMedian(values) {
	if (values.length === 0) {
		return 0;
	}
	const sorted = [...values].sort((a, b) => a - b);
	const middle = Math.floor(sorted.length / 2);
	return sorted.length % 2 === 1
		? sorted[middle]
		: Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}
