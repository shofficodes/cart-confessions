import { getOrderDetails } from "../data/build-order-details.js";
import { getSession } from "../data/session.js";
import { renderOrder } from "../templates/render-order.js";
import { initDialog } from "./dialog.js";

const DIALOG = document.querySelector(".js_order_dialog");
const TITLE = DIALOG.querySelector(".js_order_title");
const CONTENT = DIALOG.querySelector(".js_order_content");

/**
 * Opens the overview of the chosen order.
 * @param {MouseEvent} event - Click event inside the ranking.
 */
function handleOrderClick({ target }) {
	const button = target.closest("[data-index]");
	if (!button) {
		return;
	}
	const { purchases, filter } = getSession();
	const order = getOrderDetails(purchases, filter, Number(button.dataset.index));
	TITLE.textContent = order.title;
	CONTENT.innerHTML = renderOrder(order);
	DIALOG.showModal();
	DIALOG.scrollTop = 0;
}

/** Removes the order from the page. */
function clearOrder() {
	TITLE.textContent = "";
	CONTENT.innerHTML = "";
}

/** Closes the dialog, for example when "back" opens another view. */
export function closeOrderDialog() {
	DIALOG.close();
}

/** Connects the ranking of the largest orders with the dialog. */
export function initOrderDialog() {
	document.querySelector(".js_largest").addEventListener("click", handleOrderClick);
	DIALOG.addEventListener("close", clearOrder);
	initDialog(DIALOG);
}
