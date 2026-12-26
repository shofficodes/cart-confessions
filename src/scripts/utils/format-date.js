import { getWeekday } from "./periods.js";

const DAY = 86400000;
const DAYS_PER_WEEK = 7;
const THURSDAY = 3;
const MONTHS_PER_QUARTER = 3;
const FULL_LABEL_LIMIT = 6;

/**
 * Formats a date in German.
 * @param {number} time - Milliseconds since 1970.
 * @param {Intl.DateTimeFormatOptions} options - Parts to show.
 * @returns {string} Formatted date.
 */
function format(time, options) {
	return new Date(time).toLocaleDateString("de-DE", options);
}

/**
 * Formats a day with digits.
 * @param {number} time - Milliseconds since 1970.
 * @returns {string} Text such as "08.12.2025".
 */
export function formatDay(time) {
	return format(time, { day: "2-digit", month: "2-digit", year: "numeric" });
}

/**
 * Formats a day for a date field.
 * @param {number} time - Milliseconds since 1970.
 * @returns {string} Local date such as "2025-12-08".
 */
export function formatDateField(time) {
	const date = new Date(time);
	const month = String(date.getMonth() + 1).padStart(2, "0");
	return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, "0")}`;
}

/**
 * Formats a month.
 * @param {number} time - Milliseconds since 1970.
 * @returns {string} Text such as "Dezember 2025".
 */
export function formatMonth(time) {
	return format(time, { month: "long", year: "numeric" });
}

/**
 * Returns the ISO 8601 number of a calendar week. The Thursday decides about the year.
 * @param {number} time - Milliseconds since 1970.
 * @returns {number} Week from 1 to 53.
 */
export function getWeekNumber(time) {
	const date = new Date(time);
	const thursday = date.getDate() - getWeekday(date) + THURSDAY;
	const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), thursday));
	const dayOfYear = (day.getTime() - Date.UTC(day.getUTCFullYear(), 0)) / DAY;
	return Math.floor(dayOfYear / DAYS_PER_WEEK) + 1;
}

/**
 * Returns the number of the quarter.
 * @param {number} time - Milliseconds since 1970.
 * @returns {number} Quarter from 1 to 4.
 */
function getQuarter(time) {
	return Math.floor(new Date(time).getMonth() / MONTHS_PER_QUARTER) + 1;
}

const NAMES = {
	weeks: (start) => `KW ${getWeekNumber(start)} (ab ${formatDay(start)})`,
	months: formatMonth,
	quarters: (start) => `Q${getQuarter(start)} ${new Date(start).getFullYear()}`,
	years: (start) => String(new Date(start).getFullYear()),
};

const SHORT_NAMES = {
	weeks: (start) => `KW ${getWeekNumber(start)}`,
	months: (start) => format(start, { month: "short" }).slice(0, 3),
	quarters: (start) => `Q${getQuarter(start)}`,
	years: NAMES.years,
};

/**
 * Names a period.
 * @param {"weeks"|"months"|"quarters"|"years"} interval - Kind of period.
 * @param {number} start - Start of the period.
 * @returns {string} Text such as "Q4 2025".
 */
export function formatPeriod(interval, start) {
	return NAMES[interval](start);
}

/**
 * Names the periods below a chart. Long charts only mark the start of each year.
 * @param {"weeks"|"months"|"quarters"|"years"} interval - Kind of period.
 * @param {number[]} starts - Start of every period.
 * @param {number} step - Within one year, every n-th period gets a label.
 * @returns {string[]} Labels, empty where no label is shown.
 */
export function getPeriodLabels(interval, starts, step) {
	const years = starts.map((start) => new Date(start).getFullYear());
	const isOneYear = years.at(-1) - years[Math.min(1, years.length - 1)] === 0;
	if (interval === "years" || isOneYear) {
		return starts.map((start, index) => (index % step === 0 ? SHORT_NAMES[interval](start) : ""));
	}
	if (starts.length <= FULL_LABEL_LIMIT) {
		return starts.map((start) => `${SHORT_NAMES[interval](start)} ${formatShortYear(start)}`);
	}
	return years.map((year, index) => (index > 0 && year !== years[index - 1] ? String(year) : ""));
}

/**
 * Shortens the year.
 * @param {number} start - Start of a period.
 * @returns {string} Text such as "25".
 */
function formatShortYear(start) {
	return String(new Date(start).getFullYear()).slice(-2);
}
