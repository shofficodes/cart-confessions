const DAYS_PER_WEEK = 7;
const MONTHS_PER_QUARTER = 3;

/** Local start of the period a date belongs to, and the start of the following period. */
const PERIODS = {
	weeks: {
		getStart: (date) =>
			new Date(date.getFullYear(), date.getMonth(), date.getDate() - getWeekday(date)),
		getNext: (start) =>
			new Date(start.getFullYear(), start.getMonth(), start.getDate() + DAYS_PER_WEEK),
	},
	months: {
		getStart: (date) => new Date(date.getFullYear(), date.getMonth()),
		getNext: (start) => new Date(start.getFullYear(), start.getMonth() + 1),
	},
	quarters: {
		getStart: (date) =>
			new Date(date.getFullYear(), date.getMonth() - (date.getMonth() % MONTHS_PER_QUARTER)),
		getNext: (start) => new Date(start.getFullYear(), start.getMonth() + MONTHS_PER_QUARTER),
	},
	years: {
		getStart: (date) => new Date(date.getFullYear(), 0),
		getNext: (start) => new Date(start.getFullYear() + 1, 0),
	},
};

/**
 * Returns the weekday, starting on Monday.
 * @param {Date} date - Local date.
 * @returns {number} 0 for Monday to 6 for Sunday.
 */
export function getWeekday(date) {
	return (date.getDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
}

/**
 * Returns the start of the period a moment belongs to, in the time zone of the browser.
 * @param {"weeks"|"months"|"quarters"|"years"} interval - Kind of period.
 * @param {number} time - Milliseconds since 1970.
 * @returns {number} Start in milliseconds since 1970.
 */
export function getPeriodStart(interval, time) {
	return PERIODS[interval].getStart(new Date(time)).getTime();
}

/**
 * Lists all periods between two moments, including those without purchases.
 * @param {"weeks"|"months"|"quarters"|"years"} interval - Kind of period.
 * @param {number} from - First moment.
 * @param {number} to - Last moment.
 * @returns {number[]} Start of every period.
 */
export function getPeriodStarts(interval, from, to) {
	const { getStart, getNext } = PERIODS[interval];
	const starts = [];
	for (let start = getStart(new Date(from)); start.getTime() <= to; start = getNext(start)) {
		starts.push(start.getTime());
	}
	return starts;
}

/**
 * Returns the first and last moment of a year.
 * @param {number} year - Calendar year.
 * @returns {{from: number, to: number}} Range including both ends.
 */
export function getYearRange(year) {
	const from = new Date(year, 0).getTime();
	return { from, to: new Date(year + 1, 0).getTime() - 1 };
}
