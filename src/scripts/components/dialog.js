/**
 * Connects the close button of a dialog and closes it on clicks outside of its content.
 * @param {HTMLDialogElement} dialog - Dialog with a close button.
 */
export function initDialog(dialog) {
	dialog.querySelector(".js_dialog_close").addEventListener("click", () => dialog.close());
	dialog.addEventListener("click", ({ target }) => {
		if (target === dialog) {
			dialog.close();
		}
	});
}
