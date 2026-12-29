import { getMonthTable } from "../data/build-month-table.js";
import { getSession } from "../data/session.js";
import { renderTable } from "../templates/render-data-table.js";
import { renderMoreButtons } from "../templates/render-more-buttons.js";
import { renderPanelText } from "../templates/render-panel-text.js";
import { getLengthButtons } from "../utils/list-length.js";
import { initDialog } from "./dialog.js";

const DIALOG = document.querySelector(".js_months_dialog");
const CONTENT = DIALOG.querySelector(".js_months_content");
const SHORT_LENGTH = 5;
const STEP = 10;

let length = SHORT_LENGTH;

/** Shows the most expensive months of the period that is selected in the dashboard. */
function showMonths() {
	const { purchases, filter } = getSession();
	const table = getMonthTable(purchases, filter);
	const limits = { length, total: table.rows.length, short: SHORT_LENGTH, step: STEP };
	const options = { list: "months", title: "Monate", buttons: getLengthButtons(limits) };
	CONTENT.innerHTML = [
		renderPanelText(table.caption),
		renderTable({ ...table, rows: table.rows.slice(0, length) }),
		renderMoreButtons(options),
	].join("");
}

/**
 * Changes the number of months and keeps the keyboard focus on the buttons.
 * @param {MouseEvent} event - Click event inside the dialog.
 */
function handleLengthClick({ target }) {
	const { action } = target.closest("[data-action]")?.dataset ?? {};
	if (action) {
		length = action === "more" ? length + STEP : SHORT_LENGTH;
		showMonths();
		CONTENT.querySelector("[data-action]").focus({ preventScroll: action === "more" });
	}
}

/**
 * Opens the dialog from the key figure.
 * @param {MouseEvent} event - Click event inside the key figures.
 */
function handleOpenClick({ target }) {
	if (target.closest("[data-dialog='months']")) {
		length = SHORT_LENGTH;
		showMonths();
		DIALOG.showModal();
	}
}

/** Connects the key figure "Teuerster Monat" with the dialog. */
export function initMonthsDialog() {
	document.querySelector(".js_kpi_list").addEventListener("click", handleOpenClick);
	CONTENT.addEventListener("click", handleLengthClick);
	DIALOG.addEventListener("close", () => CONTENT.replaceChildren());
	initDialog(DIALOG);
}
