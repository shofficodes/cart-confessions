import { ACCEPTED_EXTENSIONS } from "../config.js";

const CSV_PATH = /^(?!.*__MACOSX\/).*\.csv$/i;
const ZIP_PATH = /^(?!.*__MACOSX\/).*\.zip$/i;

/**
 * Checks whether a file name ends with a supported extension.
 * @param {string} fileName - Name of the chosen file.
 * @returns {boolean} True for ZIP and CSV files.
 */
export function isAcceptedFileName(fileName) {
	const name = fileName.toLowerCase();
	return ACCEPTED_EXTENSIONS.some((extension) => name.endsWith(extension));
}

/**
 * Checks for CSV files. Additional files of macOS do not count.
 * @param {string} path - Path or name of a file.
 * @returns {boolean} True for CSV files.
 */
export function isCsvPath(path) {
	return CSV_PATH.test(path);
}

/**
 * Selects the files of a folder that can contain orders. ZIP files only count in folders without
 * CSV files, because they usually are the packed copy.
 * @template {{path: string}} T
 * @param {T[]} files - All files of the folder.
 * @returns {T[]} CSV files or ZIP files.
 */
export function getExportFiles(files) {
	const csvFiles = files.filter(({ path }) => isCsvPath(path));
	return csvFiles.length > 0 ? csvFiles : files.filter(({ path }) => ZIP_PATH.test(path));
}
