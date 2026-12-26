import { ACCEPTED_EXTENSIONS } from "../config.js";

/**
 * Checks whether a file name ends with a supported extension.
 * @param {string} fileName - Name of the chosen file.
 * @returns {boolean} True for ZIP and CSV files.
 */
export function isAcceptedFileName(fileName) {
	const name = fileName.toLowerCase();
	return ACCEPTED_EXTENSIONS.some((extension) => name.endsWith(extension));
}
