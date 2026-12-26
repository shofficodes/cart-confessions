const RELEASE_DELAY_MS = 60000;

const activeUrls = new Set();

/**
 * Releases a created file.
 * @param {string} url - Object URL.
 */
function releaseUrl(url) {
	URL.revokeObjectURL(url);
	activeUrls.delete(url);
}

/** Releases all created files at once. */
export function clearDownloads() {
	activeUrls.forEach(releaseUrl);
}

/**
 * Hands a file over to the browser as download. No data leaves the device. The memory is released
 * later, because browsers may still read the file after the click.
 * @param {File} file - File to save.
 */
export function downloadFile(file) {
	const link = document.createElement("a");
	const url = URL.createObjectURL(file);
	activeUrls.add(url);
	link.href = url;
	link.download = file.name;
	link.click();
	setTimeout(releaseUrl, RELEASE_DELAY_MS, url);
}
