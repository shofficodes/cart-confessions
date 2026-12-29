import { ALL_YEARS, CUSTOM_RANGE, INTERVALS, NO_MATCH_TEXT, RANGE_ERROR } from "../config.js";
import { getDashboard } from "../data/build-dashboard.js";
import { getDateFields } from "../data/select-purchases.js";
import { getSession, updateSession } from "../data/session.js";
import { renderBarChart, renderPlainBarChart } from "../templates/render-bar-chart.js";
import { renderChoiceButtons } from "../templates/render-choice-buttons.js";
import { renderDataTable } from "../templates/render-data-table.js";
import { renderHeatmap, renderHeatmapLegend } from "../templates/render-heatmap.js";
import { renderKpiList } from "../templates/render-kpi-list.js";
import { renderLineChart } from "../templates/render-line-chart.js";
import { renderDetailText, renderEmptyPanel } from "../templates/render-panel-text.js";
import { formatCount } from "../utils/format-number.js";
import {
	clearLists,
	focusChange,
	LIST_NAMES,
	renderExpandableList,
	updateListLength,
} from "./expandable-lists.js";
import { updateScrollFocus } from "./scroll-focus.js";

const VIEW = document.getElementById("view-dashboard");
const DATE_INPUTS = [...VIEW.querySelectorAll(".js_range_filter input")];
const EMPTY_TEXT = "Noch keine Daten geladen.";
const EMPTY_SOURCE = "Noch keine Datei ausgewertet. Wähle zuerst deinen Amazon-Export aus.";
const PANELS = ["trend", "times", "weekdays", ...LIST_NAMES];

const EMPTY_FIGURES = [
	"Ausgaben",
	"Bestellungen",
	"Artikel",
	"Ø pro Bestellung",
	"Erstattet",
	"Teuerster Monat",
].map((label) => ({ label, value: "–", detail: "Keine Daten" }));

let interval = INTERVALS[0].id;

/**
 * Returns an element of the dashboard by its hook class.
 * @param {string} name - Hook name without the js_ prefix.
 * @returns {HTMLElement} Matching element.
 */
function getSlot(name) {
	return VIEW.querySelector(`.js_${name}`);
}

/** Shows the years and the custom range with the active choice. */
function updatePeriodFilter() {
	const { years, filter } = getSession();
	const periods = [
		{ id: ALL_YEARS, label: "Alle Jahre" },
		...years.map((year) => ({ id: year, label: year })),
		...(filter ? [{ id: CUSTOM_RANGE, label: "Eigener Zeitraum" }] : []),
	];
	const period = filter?.period ?? ALL_YEARS;
	getSlot("year_filter").innerHTML = renderChoiceButtons(periods, period, "chip_group__chip");
	getSlot("range_filter").hidden = period !== CUSTOM_RANGE;
	DATE_INPUTS.filter((input) => input.value !== (filter?.[input.name] ?? "")).forEach((input) => {
		input.value = filter?.[input.name] ?? "";
	});
}

/** Shows the buttons for view and currency. A single currency needs no choice. */
function updateFilters() {
	const { currencies, filter } = getSession();
	const choices = currencies.map((currency) => ({ id: currency, label: currency }));
	const segment = "segmented_control__option";
	updatePeriodFilter();
	getSlot("range_error").textContent = "";
	getSlot("interval_filter").innerHTML = renderChoiceButtons(INTERVALS, interval, segment);
	getSlot("currency_filter").innerHTML = renderChoiceButtons(choices, filter?.currency, segment);
	getSlot("currency_filter").hidden = choices.length < 2;
}

/**
 * Shows the dashboard frame without figures.
 * @param {string} text - Reason for the missing figures.
 */
function showEmptyPanels(text) {
	getSlot("dashboard_balance").textContent = "";
	getSlot("kpi_list").innerHTML = renderKpiList(EMPTY_FIGURES);
	getSlot("trend_title").textContent = INTERVALS.find(({ id }) => id === interval).title;
	PANELS.forEach((name) => {
		getSlot(name).innerHTML = renderEmptyPanel(text);
	});
}

/**
 * Shows the trend chart with its table. Long charts start with the most recent bars.
 * @param {object} trend - Formatted chart.
 */
function showTrend(trend) {
	getSlot("trend_title").textContent = trend.title;
	getSlot("trend").innerHTML = [
		renderBarChart(trend),
		renderDetailText(trend.summary),
		renderDataTable(trend.table),
	].join("");
	const scroller = getSlot("chart_scroller");
	scroller.scrollLeft = scroller.scrollWidth;
}

/**
 * Shows the categories or one of the rankings.
 * @param {string} name - One of LIST_NAMES.
 * @param {object} model - Formatted dashboard data.
 */
function showList(name, model) {
	getSlot(name).innerHTML = renderExpandableList(name, model);
}

/**
 * Shows key figures, categories and rankings.
 * @param {object} model - Formatted dashboard data.
 */
function showFigures(model) {
	getSlot("dashboard_balance").textContent = model.balance;
	getSlot("kpi_list").innerHTML = renderKpiList(model.figures);
	LIST_NAMES.forEach((name) => showList(name, model));
}

/**
 * Shows shopping times and weekdays.
 * @param {object} model - Formatted dashboard data.
 */
function showTimes({ times, weekdays }) {
	getSlot("times").innerHTML = [
		renderDetailText(times.summary),
		renderHeatmap(times.detailedRows, "detailed", times.description),
		renderHeatmap(times.compactRows, "compact", times.description),
		renderHeatmapLegend(),
		renderDataTable(times.table),
	].join("");
	getSlot("weekdays").innerHTML = renderPlainBarChart(weekdays);
}

/**
 * Shows the running total of the complete order history.
 * @param {{value: string}} [total] - Formatted total, missing without data.
 */
function showTotal(total) {
	getSlot("total_value").textContent = total?.value ?? "";
	getSlot("total").innerHTML = total ? renderLineChart(total) : renderEmptyPanel(EMPTY_TEXT);
}

/** Names the file and the rows that are missing in the analysis. */
function updateSource() {
	const { fileName, skippedRows } = getSession();
	const rows = formatCount(skippedRows, "unvollständige Zeile", "unvollständige Zeilen");
	getSlot("dashboard_source").textContent = [
		...[fileName, "ausgewertet in deinem Browser", "Stornos und Erstattungen sind abgezogen"],
		...(skippedRows > 0 ? [`${rows} übersprungen`] : []),
	].join(" · ");
}

/** Shows the frame before a file was chosen. */
function showStart() {
	getSlot("dashboard_status").textContent = "";
	getSlot("dashboard_source").textContent = EMPTY_SOURCE;
	showEmptyPanels(EMPTY_TEXT);
	showTotal();
}

/**
 * Shows the filtered purchases.
 * @param {object[]} purchases - All purchases.
 * @param {import("../data/select-purchases.js").Filter} filter - Period and currency.
 */
function showPurchases(purchases, filter) {
	const model = getDashboard(purchases, filter, interval);
	updateSource();
	showTotal(model.total);
	getSlot("dashboard_status").textContent = model.isEmpty ? NO_MATCH_TEXT : model.status;
	if (model.isEmpty) {
		showEmptyPanels(NO_MATCH_TEXT);
		return;
	}
	showFigures(model);
	showTrend(model.trend);
	showTimes(model);
	updateScrollFocus();
}

/** Renders the dashboard from the session. */
export function updateDashboard() {
	const { purchases, filter } = getSession();
	updateFilters();
	if (purchases.length === 0) {
		showStart();
		return;
	}
	showPurchases(purchases, filter);
}

/** Removes all figures and choices of a deleted import. */
export function clearDashboard() {
	[interval] = INTERVALS.map(({ id }) => id);
	clearLists();
	updateDashboard();
}

/**
 * Applies a filter button and keeps the keyboard focus on it.
 * @param {MouseEvent} event - Click event inside a button group.
 * @param {(choice: string) => void} setChoice - Stores the choice.
 */
function handleChoiceClick(event, setChoice) {
	const button = event.target.closest("[data-choice]");
	if (!button) {
		return;
	}
	const group = event.currentTarget;
	setChoice(button.dataset.choice);
	updateDashboard();
	group.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
}

/**
 * Changes fields of the shared filter.
 * @param {object} changes - Filter fields to replace.
 */
function updateFilter(changes) {
	updateSession({ filter: { ...getSession().filter, ...changes } });
}

/**
 * Selects a year, all years or a custom range. The custom range starts with the current period.
 * @param {string} period - Choice of the user.
 */
function updatePeriod(period) {
	const { purchases, filter } = getSession();
	const isNewRange = period === CUSTOM_RANGE && filter.period !== CUSTOM_RANGE;
	updateFilter({ period, ...(isNewRange ? getDateFields(purchases, filter) : {}) });
}

/** Applies the date fields. An invalid range keeps the last result. */
function handleRangeChange() {
	const [from, to] = DATE_INPUTS.map(({ value }) => value);
	const isValid = !from || !to || from <= to;
	getSlot("range_error").textContent = isValid ? "" : RANGE_ERROR;
	if (isValid) {
		updateFilter({ from, to });
		updateDashboard();
	}
}

/**
 * Shows the exact value of a bar or cell in the text line of its panel.
 * @param {PointerEvent} event - Pointer event inside the dashboard.
 */
function handlePointerOver(event) {
	const line = event.target.closest(".panel")?.querySelector(".js_detail_text");
	if (line) {
		line.textContent = event.target.dataset.detail ?? line.dataset.summary;
	}
}

/**
 * Shows more or fewer entries of a list. All other panels stay as they are.
 * @param {MouseEvent} event - Click event inside the dashboard.
 */
function handleListClick({ target }) {
	const button = target.closest("[data-list]");
	if (!button) {
		return;
	}
	const { list, action } = button.dataset;
	const { purchases, filter } = getSession();
	const slot = getSlot(list);
	const oldLength = slot.querySelectorAll("li").length;
	updateListLength(list, action);
	showList(list, getDashboard(purchases, filter, interval));
	updateScrollFocus();
	focusChange(slot, oldLength);
}

const CHOICE_SETTERS = {
	year_filter: updatePeriod,
	currency_filter: (currency) => updateFilter({ currency }),
	interval_filter: (id) => {
		interval = id;
	},
};

/** Connects all filters and charts and renders the first state. */
export function initDashboard() {
	Object.entries(CHOICE_SETTERS).forEach(([name, setChoice]) => {
		getSlot(name).addEventListener("click", (event) => handleChoiceClick(event, setChoice));
	});
	getSlot("range_filter").addEventListener("change", handleRangeChange);
	VIEW.addEventListener("pointerover", handlePointerOver);
	VIEW.addEventListener("click", handleListClick);
	updateDashboard();
}
