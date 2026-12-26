/**
 * Remembers the result of a calculation for each list. The list must not change afterwards. Results
 * are released together with their list.
 * @template T
 * @param {(records: object[]) => T} calculate - Calculation that only depends on the list.
 * @returns {(records: object[]) => T} Function that calculates once per list.
 */
export function getCached(calculate) {
	const results = new WeakMap();
	return (records) => {
		if (!results.has(records)) {
			results.set(records, calculate(records));
		}
		return results.get(records);
	};
}
