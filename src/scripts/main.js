import { initCoffeeDialog } from "./components/coffee-dialog.js";
import { clearDashboard, initDashboard, updateDashboard } from "./components/dashboard-view.js";
import { clearDownloads } from "./components/download.js";
import { clearImportError, hasImportError } from "./components/error-view.js";
import { initExportView, updateExportView } from "./components/export-view.js";
import {
	handleFileChange,
	hasPurchases,
	initFileImport,
	isImporting,
	updateStartView,
} from "./components/file-import.js";
import { clearProcessView } from "./components/process-view.js";
import { handleViewChange, initRouter, setRouteGuard } from "./components/router.js";
import { initScrollFocus, updateScrollFocus } from "./components/scroll-focus.js";
import { handleSessionEnd } from "./data/session.js";

const VIEW_UPDATES = {
	start: updateStartView,
	dashboard: updateDashboard,
	export: updateExportView,
};

const ROUTE_GUARDS = {
	dashboard: hasPurchases,
	export: hasPurchases,
	process: isImporting,
	error: hasImportError,
};

const SESSION_CLEANERS = [
	clearDashboard,
	updateExportView,
	clearProcessView,
	clearImportError,
	clearDownloads,
];

/** Starts the application. */
function init() {
	initCoffeeDialog();
	initFileImport();
	initDashboard();
	initExportView();
	Object.entries(ROUTE_GUARDS).forEach(([view, canOpen]) => setRouteGuard(view, canOpen));
	initScrollFocus();
	handleViewChange(updateScrollFocus);
	handleViewChange((view) => VIEW_UPDATES[view]?.());
	SESSION_CLEANERS.forEach(handleSessionEnd);
	initRouter();
	handleFileChange();
}

init();
