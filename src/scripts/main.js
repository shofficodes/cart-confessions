import { initCoffeeDialog } from "./components/coffee-dialog.js";
import { initDashboard, updateDashboard } from "./components/dashboard-view.js";
import { hasImportError } from "./components/error-view.js";
import { initExportView, updateExportView } from "./components/export-view.js";
import { initFileImport } from "./components/file-import.js";
import { handleViewChange, initRouter, setRouteGuard } from "./components/router.js";
import { getSession } from "./data/session.js";

const VIEW_UPDATES = { dashboard: updateDashboard, export: updateExportView };

/** Starts the application. */
function init() {
	initCoffeeDialog();
	initFileImport();
	initDashboard();
	initExportView();
	setRouteGuard("process", () => getSession().fileName !== "");
	setRouteGuard("error", hasImportError);
	handleViewChange((view) => VIEW_UPDATES[view]?.());
	initRouter();
}

init();
