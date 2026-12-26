/**
 * Groups records. Replaces Map.groupBy, which older supported browsers lack.
 * @param {object[]} records - Records.
 * @param {(record: object) => string|number} getKey - Returns the group of a record.
 * @returns {Map<string|number, object[]>} Records per group, in order of first appearance.
 */
export function getGroups(records, getKey) {
	const groups = new Map();
	records.forEach((record) => {
		const key = getKey(record);
		if (!groups.has(key)) {
			groups.set(key, []);
		}
		groups.get(key).push(record);
	});
	return groups;
}
