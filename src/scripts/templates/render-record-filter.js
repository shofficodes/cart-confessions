import { ALL_YEARS, CUSTOM_RANGE, RECORD_SORTS, RECORD_STATES } from "../config.js";
import { escapeHtml } from "../utils/escape-html.js";

/**
 * Renders a select field with its label.
 * @param {{name: string, label: string}} field - Form name and visible label.
 * @param {{id: string, label: string}[]} choices - Options.
 * @param {string} [selectedId] - Preselected option, by default the first one.
 * @returns {string} HTML label.
 */
function renderSelect({ name, label }, choices, selectedId = choices[0]?.id) {
	const options = choices.map(({ id, label: text }) => {
		const state = id === selectedId ? " selected" : "";
		return `<option value="${escapeHtml(id)}"${state}>${escapeHtml(text)}</option>`;
	});
	return `<label class="form_field">${label}<select class="form_field__input" name="${name}" autocomplete="off">${options.join("")}</select></label>`;
}

/**
 * Renders the period with the fields of a custom range.
 * @param {string[]} years - Years with purchases.
 * @param {import("../data/select-purchases.js").Filter} filter - Preselected period.
 * @returns {string} HTML fields.
 */
function renderPeriod(years, { period, from, to }) {
	const periods = [
		{ id: ALL_YEARS, label: "Alle Jahre" },
		...years.map((year) => ({ id: year, label: year })),
		{ id: CUSTOM_RANGE, label: "Eigener Zeitraum" },
	];
	return `${renderSelect({ name: "period", label: "Zeitraum" }, periods, period)}
		<div class="record_filter__pair js_record_dates" hidden>
			<label class="form_field">Von<input class="form_field__input" name="from" type="date" value="${escapeHtml(from)}" autocomplete="off"></label>
			<label class="form_field">Bis<input class="form_field__input" name="to" type="date" value="${escapeHtml(to)}" autocomplete="off"></label>
		</div>`;
}

/**
 * Renders the limits for the value.
 * @returns {string} HTML fields.
 */
function renderAmounts() {
	const attributes = `class="form_field__input" type="text" inputmode="decimal" autocomplete="off"`;
	return `<div class="record_filter__pair">
			<label class="form_field">Betrag ab<input ${attributes} name="min" placeholder="z.&nbsp;B. 50"></label>
			<label class="form_field">Betrag bis<input ${attributes} name="max" placeholder="z.&nbsp;B. 200"></label>
		</div>`;
}

/**
 * Renders the category and the currency. A single currency needs no choice.
 * @param {{currencies: string[], categories: string[]}} choices - Available values.
 * @param {string} currency - Preselected currency.
 * @returns {string} HTML fields.
 */
function renderLists({ currencies, categories }, currency) {
	const names = categories.map((name) => ({ id: name, label: name }));
	const codes = currencies.map((code) => ({ id: code, label: code }));
	const field = { name: "currency", label: "Währung" };
	return [
		renderSelect({ name: "category", label: "Kategorie" }, [
			...[{ id: "", label: "Alle Kategorien" }],
			...names,
		]),
		codes.length > 1
			? renderSelect(field, codes, currency)
			: `<input name="currency" type="hidden" value="${escapeHtml(currency)}">`,
	].join("");
}

/**
 * Renders the filters that can be hidden on small screens.
 * @param {{years: string[], currencies: string[], categories: string[]}} choices - Values of the
 * imported data.
 * @param {import("../data/select-purchases.js").Filter} filter - Preselected period and currency.
 * @returns {string} HTML fields.
 */
function renderDetails(choices, filter) {
	return [
		renderPeriod(choices.years, filter),
		renderAmounts(),
		renderLists(choices, filter.currency),
		renderSelect({ name: "status", label: "Status" }, RECORD_STATES),
	].join("");
}

/**
 * Renders the search and filter fields of a list.
 * @param {{years: string[], currencies: string[], categories: string[]}} choices - Values of the
 * imported data.
 * @param {import("../data/select-purchases.js").Filter} filter - Preselected period and currency.
 * @param {boolean} isOpen - Whether all filters are visible at first.
 * @returns {string} HTML content of the form.
 */
export function renderRecordFilter(choices, filter, isOpen) {
	return `
		<label class="form_field">Suche<input class="form_field__input" name="query" type="search" placeholder="z.&nbsp;B. Kopfhörer" autocomplete="off"></label>
		${renderSelect({ name: "sort", label: "Sortierung" }, RECORD_SORTS)}
		<details class="record_filter__more"${isOpen ? " open" : ""}>
			<summary class="record_filter__toggle">Filter</summary>
			<div class="record_filter__fields">
				${renderDetails(choices, filter)}
			</div>
		</details>
		<button class="button button--secondary" type="reset">Zurücksetzen</button>`;
}
