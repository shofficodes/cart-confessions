const TIME = String.raw`(?:[T ,]+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?\s*(Z|UTC|[+-]\d{2}:?\d{2})?$`;
const ISO_DATE = new RegExp(String.raw`^(?<year>\d{4})-(?<month>\d{1,2})-(?<day>\d{1,2})${TIME}`);
const GERMAN_DATE = new RegExp(
	String.raw`^(?<day>\d{1,2})\.(?<month>\d{1,2})\.(?<year>\d{4})${TIME}`,
);
const US_DATE = new RegExp(String.raw`^(?<month>\d{1,2})/(?<day>\d{1,2})/(?<year>\d{4})${TIME}`);
const TIME_GROUP = 4;
const MS_PER_MINUTE = 60000;

/**
 * Converts a time zone to milliseconds.
 * @param {string|undefined} zone - "Z", "UTC", an offset such as "+02:00" or nothing.
 * @returns {number} Offset from UTC.
 */
function getZoneOffset(zone) {
	const match = /^([+-])(\d{2}):?(\d{2})$/.exec(zone ?? "");
	if (!match) {
		return 0;
	}
	const minutes = Number(match[2]) * 60 + Number(match[3]);
	return (match[1] === "-" ? -minutes : minutes) * MS_PER_MINUTE;
}

/**
 * Checks that a date did not roll over, as in February 30th or 25:00.
 * @param {Date} date - Date in UTC.
 * @param {number[]} parts - Expected month from 0, day, hour and minute.
 * @returns {boolean} True if all parts are unchanged.
 */
function hasParts(date, [month, day, hour, minute]) {
	return (
		date.getUTCMonth() === month &&
		date.getUTCDate() === day &&
		date.getUTCHours() === hour &&
		date.getUTCMinutes() === minute
	);
}

/**
 * Converts a date. Dates without time zone count as UTC, as in Amazon's files.
 * @param {string|null} value - ISO date, "31.12.2025 23:59" or "12/31/2025 23:59".
 * @returns {number|null} Milliseconds since 1970, null if the text is no valid date.
 */
export function parseDate(value) {
	const text = (value ?? "").trim();
	const match = ISO_DATE.exec(text) ?? GERMAN_DATE.exec(text) ?? US_DATE.exec(text);
	if (!match) {
		return null;
	}
	const { year, month, day } = match.groups;
	const [hour = 0, minute = 0, second = 0, zone] = match.slice(TIME_GROUP);
	const parts = [month - 1, Number(day), Number(hour), Number(minute)];
	const date = new Date(Date.UTC(Number(year), ...parts, Number(second)));
	return hasParts(date, parts) ? date.getTime() - getZoneOffset(zone) : null;
}
