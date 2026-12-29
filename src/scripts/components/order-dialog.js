import { getOrderDetails } from "../data/build-order-details.js";
import { getSession } from "../data/session.js";
import { renderOrder } from "../templates/render-order.js";
import { initDialog } from "./dialog.js";

const DIALOG = document.querySelector(".js_order_dialog");
const TITLE = DIALOG.querySelector(".js_order_title");
const CONTENT = DIALOG.querySelector(".js_order_content");

/**
 * Opens the overview of the chosen order.
 * @param {MouseEvent} event - Click event anywhere on the page.
 */
function handleOrderClick({ target }) {
	const button = target.closest("[data-order]");
	if (!button) {
		return;
	}
	const { order: orderId, currency } = button.dataset;
	const order = getOrderDetails(getSession().purchases, orderId, currency);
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

/** Connects all entries that belong to an order with the dialog. */
export function initOrderDialog() {
	document.addEventListener("click", handleOrderClick);
	DIALOG.addEventListener("close", clearOrder);
	initDialog(DIALOG);
}
