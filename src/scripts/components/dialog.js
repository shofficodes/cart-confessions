/**
 * Connects the close button of a dialog. Clicks outside of its content and the way back in the
 * browser close it, too.
 * @param {HTMLDialogElement} dialog - Dialog with a close button.
 */
export function initDialog(dialog) {
	dialog.querySelector(".js_dialog_close").addEventListener("click", () => dialog.close());
	window.addEventListener("hashchange", () => dialog.close());
	dialog.addEventListener("click", ({ target }) => {
		if (target === dialog) {
			dialog.close();
		}
	});
}
