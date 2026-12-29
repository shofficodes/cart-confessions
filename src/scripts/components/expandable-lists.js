import { renderDataTable } from "../templates/render-data-table.js";
import { renderMoreButtons } from "../templates/render-more-buttons.js";
import { renderEmptyPanel, renderPanelText } from "../templates/render-panel-text.js";
import { renderRankingList } from "../templates/render-ranking-list.js";
import { renderShareList } from "../templates/render-share-list.js";

const SHORT_LENGTH = 5;
const STEP = 10;
const LESS = { action: "less", text: "Weniger anzeigen" };
const RANKINGS = {
	frequent: { title: "Häufig gekauft", note: "Kein Artikel wurde mehrfach gekauft." },
	expensive: { title: "Teuerste Artikel", note: "Alle Artikel wurden storniert oder erstattet." },
	largest: {
		title: "Größte Bestellungen",
		note: "Alle Bestellungen wurden storniert oder erstattet.",
		isClickable: true,
	},
};

/** Names of the lists that can show more entries. */
export const LIST_NAMES = ["categories", ...Object.keys(RANKINGS)];

const extraEntries = new Map();

/** Shortens all lists. */
export function clearLists() {
	extraEntries.clear();
}

/**
 * Renders the categories, either the highest ones or all.
 * @param {object} categories - Short and complete list, note and table.
 * @returns {string} HTML content of the panel.
 */
function renderCategories({ list, allCategories, note, table }) {
	const isOpen = extraEntries.has("categories");
	const more = { action: "more", text: `Alle ${allCategories.length} Kategorien anzeigen` };
	const buttons = allCategories.length > list.length ? [isOpen ? LESS : more] : [];
	return [
		renderShareList(isOpen ? allCategories : list),
		renderMoreButtons({ list: "categories", title: "Kategorien", buttons }),
		note && renderPanelText(note),
		renderDataTable(table),
	].join("");
}

/**
 * Lists the possible changes of a ranking.
 * @param {number} length - Current number of entries.
 * @param {number} total - Number of all entries.
 * @returns {{action: string, text: string}[]} Buttons.
 */
function getRankingButtons(length, total) {
	const next = Math.min(STEP, total - length);
	return [
		...(next > 0 ? [{ action: "more", text: `${next} mehr anzeigen` }] : []),
		...(length > SHORT_LENGTH ? [LESS] : []),
	];
}

/**
 * Renders the first entries of a ranking.
 * @param {string} name - Name of the ranking.
 * @param {{total: number, getEntries: (length: number) => object[]}} ranking - Ranking.
 * @returns {string} HTML content of the panel.
 */
function renderRanking(name, { total, getEntries }) {
	const { title, note, isClickable } = RANKINGS[name];
	if (total === 0) {
		return renderEmptyPanel(note);
	}
	const length = SHORT_LENGTH + (extraEntries.get(name) ?? 0);
	const buttons = getRankingButtons(length, total);
	const isExpanded = length > SHORT_LENGTH;
	const list = renderRankingList(getEntries(length), { isExpanded, isClickable });
	return list + renderMoreButtons({ list: name, title, buttons });
}

/**
 * Renders one of the lists in its current length.
 * @param {string} name - One of LIST_NAMES.
 * @param {object} model - Formatted dashboard data.
 * @returns {string} HTML content of the panel.
 */
export function renderExpandableList(name, { categories, rankings }) {
	return name === "categories" ? renderCategories(categories) : renderRanking(name, rankings[name]);
}

/**
 * Changes the length of a list.
 * @param {string} name - One of LIST_NAMES.
 * @param {string} action - "more" or "less".
 */
export function updateListLength(name, action) {
	if (action === "less") {
		extraEntries.delete(name);
		return;
	}
	extraEntries.set(name, (extraEntries.get(name) ?? 0) + STEP);
}

/**
 * Moves the focus to the first new entry, or to the button after the list became shorter.
 * @param {HTMLElement} panel - Element that contains the list.
 * @param {number} oldLength - Number of entries before the change.
 */
export function focusChange(panel, oldLength) {
	const entries = panel.querySelectorAll("li");
	const target = entries[oldLength] ?? panel.querySelector("[data-action]");
	if (target.matches("li")) {
		target.tabIndex = -1;
	}
	target.focus();
}
