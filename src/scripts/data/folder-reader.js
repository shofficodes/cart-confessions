import { getExportFiles } from "../utils/file-type.js";

/**
 * @typedef {object} ExportFile
 * @property {string} path - Path inside the chosen folder, or the name of a single file.
 * @property {File} file - File on the device.
 */

/**
 * Lists the content of a folder. Browsers return it in parts, the last one is empty.
 * @param {FileSystemDirectoryEntry} folder - Dropped folder.
 * @returns {Promise<FileSystemEntry[]>} Files and folders.
 */
async function loadChildren(folder) {
	const reader = folder.createReader();
	const loadPart = () => new Promise((resolve, reject) => reader.readEntries(resolve, reject));
	const children = [];
	for (let part = await loadPart(); part.length > 0; part = await loadPart()) {
		children.push(...part);
	}
	return children;
}

/**
 * Opens a file of a dropped folder.
 * @param {{path: string, entry: FileSystemFileEntry}} item - File with its path.
 * @returns {Promise<ExportFile>} File that can be read.
 */
async function loadFile({ path, entry }) {
	return { path, file: await new Promise((resolve, reject) => entry.file(resolve, reject)) };
}

/**
 * Finds the relevant files in dropped folders, including all subfolders.
 * @param {FileSystemEntry[]} entries - Dropped files and folders.
 * @param {AbortSignal} signal - Stops the search.
 * @returns {Promise<ExportFile[]>} Files that can contain orders.
 */
export async function loadDroppedFiles(entries, signal) {
	const waiting = [...entries];
	const files = [];
	while (waiting.length > 0) {
		signal.throwIfAborted();
		const entry = waiting.pop();
		if (entry.isDirectory) {
			waiting.push(...(await loadChildren(entry)));
		} else {
			files.push({ path: entry.fullPath, entry });
		}
	}
	return Promise.all(getExportFiles(files).map(loadFile));
}

/**
 * Finds the relevant files of a chosen folder.
 * @param {File[]} files - All files of the folder.
 * @returns {ExportFile[]} Files that can contain orders.
 */
export function getFolderFiles(files) {
	return getExportFiles(files.map((file) => ({ path: file.webkitRelativePath, file })));
}
