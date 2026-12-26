const RELEASE_DELAY_MS = 60000;

/**
 * Hands a file over to the browser as download. No data leaves the device. The memory is released
 * later, because browsers may still read the file after the click.
 * @param {File} file - File to save.
 */
export function downloadFile(file) {
	const link = document.createElement("a");
	link.href = URL.createObjectURL(file);
	link.download = file.name;
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), RELEASE_DELAY_MS);
}
