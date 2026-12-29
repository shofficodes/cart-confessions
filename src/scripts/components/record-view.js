import { ALL_YEARS, CUSTOM_RANGE, NO_RECORD_TEXT } from "../config.js";
import { getRecordList } from "../data/build-record-list.js";
import { getCategoryNames } from "../data/find-records.js";
import { getDateFields } from "../data/select-purchases.js";
import { getSession } from "../data/session.js";
import { renderMoreButtons } from "../templates/render-more-buttons.js";
import { renderEmptyPanel } from "../templates/render-panel-text.js";
import { renderRankingList } from "../templates/render-ranking-list.js";
import { renderRecordFilter } from "../templates/render-record-filter.js";
import { getLengthButtons } from "../utils/list-length.js";
import { getRecordFilter, getRecordFilterError } from "../utils/record-filter.js";
import { focusChange } from "./expandable-lists.js";
import { updateScrollFocus } from "./scroll-focus.js";

const STEP = 50;
const INPUT_DELAY = 150;
const WIDE_LAYOUT = "(min-width: 921px)";

/** Orders or items with their own search and filters. */
class RecordView {
	#kind;
	#slots;
	#shownFilter;
	#length = STEP;
	#timer;

	/**
	 * @param {"orders"|"items"} kind - Name of the view.
	 */
	constructor(kind) {
		const view = document.getElementById(`view-${kind}`);
		const names = ["filter", "error", "status", "list"];
		this.#kind = kind;
		this.#slots = Object.fromEntries(
			names.map((name) => [name, view.querySelector(`.js_record_${name}`)]),
		);
	}

	/** Connects filter and list. */
	init() {
		const { filter, list } = this.#slots;
		filter.addEventListener("input", (event) => this.#handleInput(event));
		filter.addEventListener("submit", (event) => event.preventDefault());
		filter.addEventListener("reset", (event) => this.#handleReset(event));
		list.addEventListener("click", (event) => this.#handleMoreClick(event));
	}

	/** Shows the list. The choices stay until the filter of the dashboard changes. */
	update() {
		const { filter } = getSession();
		if (filter && filter !== this.#shownFilter) {
			this.#shownFilter = filter;
			this.#showFilter(filter);
		}
	}

	/** Removes all imported data. */
	clear() {
		clearTimeout(this.#timer);
		this.#shownFilter = undefined;
		Object.values(this.#slots).forEach((slot) => slot.replaceChildren());
	}

	/**
	 * Renders the filter fields and the first entries.
	 * @param {import("../data/select-purchases.js").Filter} filter - Preselected period and currency.
	 */
	#showFilter(filter) {
		const { purchases, years, currencies } = getSession();
		const categories = getCategoryNames(purchases);
		const isOpen = window.matchMedia(WIDE_LAYOUT).matches;
		const choices = { years, currencies, categories };
		this.#slots.filter.innerHTML = renderRecordFilter(choices, filter, isOpen);
		this.#showResult();
	}

	/** Searches from the start of the list. Invalid fields keep the last result. */
	#showResult() {
		const values = Object.fromEntries(new FormData(this.#slots.filter));
		const error = getRecordFilterError(values);
		this.#slots.filter.querySelector(".js_record_dates").hidden = values.period !== CUSTOM_RANGE;
		this.#slots.error.textContent = error;
		if (error === "") {
			this.#length = STEP;
			this.#showEntries(getRecordFilter(values));
		}
	}

	/**
	 * Renders the entries up to the current length.
	 * @param {import("../data/find-records.js").RecordFilter} filter - Filter of the list.
	 */
	#showEntries(filter) {
		const { purchases } = getSession();
		const { total, status, getEntries } = getRecordList(purchases, this.#kind, filter);
		const limits = { length: this.#length, total, short: this.#length, step: STEP };
		const options = { list: this.#kind, title: "Liste", buttons: getLengthButtons(limits) };
		const list = renderRankingList(getEntries(this.#length), true);
		this.#slots.status.textContent = total > 0 ? status : "";
		this.#slots.list.innerHTML =
			total > 0 ? list + renderMoreButtons(options) : renderEmptyPanel(NO_RECORD_TEXT);
		updateScrollFocus();
	}

	/**
	 * Waits for a short pause while typing. A new custom range starts with the complete history.
	 * @param {InputEvent} event - Input event of the form.
	 */
	#handleInput({ target }) {
		const { from, to } = this.#slots.filter.elements;
		if (target.name === "period" && target.value === CUSTOM_RANGE && !from.value && !to.value) {
			const fields = getDateFields(getSession().purchases, { period: ALL_YEARS });
			from.value = fields.from;
			to.value = fields.to;
		}
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => this.#showResult(), INPUT_DELAY);
	}

	/**
	 * Removes all filters, also the period of the dashboard.
	 * @param {Event} event - Reset event of the form.
	 */
	#handleReset(event) {
		event.preventDefault();
		const { currency } = getSession().filter;
		clearTimeout(this.#timer);
		this.#showFilter({ period: ALL_YEARS, from: "", to: "", currency });
		this.#slots.filter.elements.query.focus();
	}

	/**
	 * Adds more entries. The filter was already checked when the list was shown.
	 * @param {MouseEvent} event - Click event inside the list.
	 */
	#handleMoreClick({ target }) {
		if (target.closest("[data-action='more']")) {
			const oldLength = this.#length;
			this.#length += STEP;
			this.#showEntries(getRecordFilter(Object.fromEntries(new FormData(this.#slots.filter))));
			focusChange(this.#slots.list, oldLength);
		}
	}
}

const VIEWS = { orders: new RecordView("orders"), items: new RecordView("items") };

/** Connects both views. */
export function initRecordViews() {
	Object.values(VIEWS).forEach((view) => view.init());
}

/** Shows all orders. */
export function updateOrdersView() {
	VIEWS.orders.update();
}

/** Shows all items. */
export function updateItemsView() {
	VIEWS.items.update();
}

/** Removes the imported data from both views. */
export function clearRecordViews() {
	Object.values(VIEWS).forEach((view) => view.clear());
}
