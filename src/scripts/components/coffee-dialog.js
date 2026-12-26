const DIALOG = document.querySelector(".js_coffee_dialog");

/**
 * Closes the dialog on clicks outside of its content.
 * @param {MouseEvent} event - Click event on the dialog.
 */
function handleBackdropClick(event) {
	if (event.target === DIALOG) {
		DIALOG.close();
	}
}

/** Connects all buttons that open or close the support dialog. */
export function initCoffeeDialog() {
	document.querySelectorAll(".js_coffee_open").forEach((button) => {
		button.addEventListener("click", () => DIALOG.showModal());
	});
	DIALOG.querySelector(".js_coffee_close").addEventListener("click", () => DIALOG.close());
	DIALOG.addEventListener("click", handleBackdropClick);
}
