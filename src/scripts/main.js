import { initCoffeeDialog } from "./components/coffee-dialog.js";
import { initDashboard, updateDashboard } from "./components/dashboard-view.js";
import { hasImportError } from "./components/error-view.js";
import { initExportView, updateExportView } from "./components/export-view.js";
import { initFileImport, isImporting, updateStartView } from "./components/file-import.js";
import { handleViewChange, initRouter, setRouteGuard } from "./components/router.js";

const VIEW_UPDATES = {
	start: updateStartView,
	dashboard: updateDashboard,
	export: updateExportView,
};

/** Starts the application. */
function init() {
	initCoffeeDialog();
	initFileImport();
	initDashboard();
	initExportView();
	setRouteGuard("process", isImporting);
	setRouteGuard("error", hasImportError);
	handleViewChange((view) => VIEW_UPDATES[view]?.());
	initRouter();
}

init();
