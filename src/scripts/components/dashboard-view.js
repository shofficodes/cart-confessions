import { ALL_YEARS, INTERVALS } from "../config.js";
import { getSession } from "../data/session.js";
import { renderBarChart, renderPlainBarChart } from "../templates/render-bar-chart.js";
import { renderChoiceButtons } from "../templates/render-choice-buttons.js";
import { renderHeatmap, renderHeatmapLegend } from "../templates/render-heatmap.js";
import { renderKpiList } from "../templates/render-kpi-list.js";
import { renderLineChart } from "../templates/render-line-chart.js";
import { renderEmptyPanel, renderPanelText } from "../templates/render-panel-text.js";
import { renderRankingList } from "../templates/render-ranking-list.js";
import { renderShareList } from "../templates/render-share-list.js";

const VIEW = document.getElementById("view-dashboard");
const EMPTY_TEXT = "Noch keine Daten geladen.";
const EMPTY_SOURCE = "Noch keine Datei ausgewertet. Wähle zuerst deinen Amazon-Export aus.";
const PANELS = ["trend", "categories", "times", "weekdays", "total"];
const RANKINGS = ["frequent", "expensive", "largest"];

const EMPTY_FIGURES = [
	"Ausgaben",
	"Bestellungen",
	"Artikel",
	"Ø pro Bestellung",
	"Erstattet",
	"Teuerster Monat",
].map((label) => ({ label, value: "–", detail: "Keine Daten" }));

const filter = { year: ALL_YEARS, interval: INTERVALS[0].id };

/**
 * Returns an element of the dashboard by its hook class.
 * @param {string} name - Hook name without the js_ prefix.
 * @returns {HTMLElement} Matching element.
 */
function getSlot(name) {
	return VIEW.querySelector(`.js_${name}`);
}

/** Shows year and interval buttons with the active choice. */
function updateFilters() {
	const years = getSession().years.map((year) => ({ id: year, label: year }));
	const yearChoices = [{ id: ALL_YEARS, label: "Alle Jahre" }, ...years];
	getSlot("year_filter").innerHTML = renderChoiceButtons(
		yearChoices,
		filter.year,
		"chip_group__chip",
	);
	getSlot("interval_filter").innerHTML = renderChoiceButtons(
		INTERVALS,
		filter.interval,
		"segmented_control__option",
	);
}

/** Shows the dashboard frame without figures. */
function showEmptyDashboard() {
	getSlot("dashboard_source").textContent = EMPTY_SOURCE;
	getSlot("kpi_list").innerHTML = renderKpiList(EMPTY_FIGURES);
	getSlot("total_value").textContent = "";
	getSlot("trend_title").textContent = INTERVALS.find(({ id }) => id === filter.interval).title;
	[...PANELS, ...RANKINGS].forEach((name) => {
		getSlot(name).innerHTML = renderEmptyPanel(EMPTY_TEXT);
	});
}

/**
 * Shows key figures, trend and categories.
 * @param {object} model - Formatted dashboard data.
 */
function showFigures({ source, figures, trend, categories }) {
	getSlot("dashboard_source").textContent = source;
	getSlot("kpi_list").innerHTML = renderKpiList(figures);
	getSlot("trend_title").textContent = trend.title;
	getSlot("trend").innerHTML = renderBarChart(trend) + renderPanelText(trend.summary);
	getSlot("categories").innerHTML = renderShareList(categories);
}

/**
 * Shows shopping times, weekdays and the running total.
 * @param {object} model - Formatted dashboard data.
 */
function showTimes({ times, weekdays, total }) {
	getSlot("times").innerHTML = [
		renderPanelText(times.summary),
		renderHeatmap(times.detailedRows, "detailed", times.description),
		renderHeatmap(times.compactRows, "compact", times.description),
		renderHeatmapLegend(),
	].join("");
	getSlot("weekdays").innerHTML = renderPlainBarChart(weekdays);
	getSlot("total_value").textContent = total.value;
	getSlot("total").innerHTML = renderLineChart(total);
}

/** Renders the dashboard from the session. */
export function updateDashboard() {
	const { dashboard } = getSession();
	updateFilters();
	if (!dashboard) {
		showEmptyDashboard();
		return;
	}
	showFigures(dashboard);
	showTimes(dashboard);
	RANKINGS.forEach((name) => {
		getSlot(name).innerHTML = renderRankingList(dashboard[name]);
	});
}

/**
 * Applies a filter button and keeps the keyboard focus on it.
 * @param {string} key - Filter field, "year" or "interval".
 * @param {MouseEvent} event - Click event inside the button group.
 */
function handleFilterClick(key, event) {
	const button = event.target.closest("[data-choice]");
	if (!button) {
		return;
	}
	const group = event.currentTarget;
	filter[key] = button.dataset.choice;
	updateDashboard();
	group.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
}

/** Connects the filters and renders the first state. */
export function initDashboard() {
	getSlot("year_filter").addEventListener("click", (event) => handleFilterClick("year", event));
	getSlot("interval_filter").addEventListener("click", (event) =>
		handleFilterClick("interval", event),
	);
	updateDashboard();
}
