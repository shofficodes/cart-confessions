import { APP_NAME, DEFAULT_VIEW, ROUTES } from "../config.js";
import { initPager } from "./pager.js";

const views = document.querySelectorAll("[data-view]");
const navLinks = document.querySelectorAll(".site_header__link");
const guards = new Map();
const listeners = [];

let currentView = DEFAULT_VIEW;

/**
 * Registers a check that may redirect to another route.
 * @param {string} view - Guarded view.
 * @param {() => boolean} canOpen - Returns false if the view must stay closed.
 */
export function setRouteGuard(view, canOpen) {
	guards.set(view, canOpen);
}

/**
 * Registers a callback for view changes.
 * @param {(view: string) => void} listener - Receives the opened view.
 */
export function handleViewChange(listener) {
	listeners.push(listener);
}

/**
 * Opens a route.
 * @param {string} route - Key of ROUTES.
 */
export function showRoute(route) {
	window.location.hash = route;
}

/**
 * Opens a route instead of the current one, so that "back" skips the current view.
 * @param {string} route - Key of ROUTES.
 */
export function replaceRoute(route) {
	window.location.replace(`#${route}`);
}

/**
 * Shows one view and hides the others.
 * @param {string} name - View name.
 */
function showView(name) {
	views.forEach((view) => {
		view.hidden = view.dataset.view !== name;
	});
	const activeView = document.getElementById(`view-${name}`);
	activeView.scrollLeft = 0;
	window.scrollTo(0, 0);
	initPager(activeView);
	currentView = name;
	listeners.forEach((listener) => listener(name));
}

/**
 * Marks the header link of the current route.
 * @param {string} route - Current route.
 */
function updateNavigation(route) {
	navLinks.forEach((link) => {
		if (link.hash === `#${route}`) {
			link.setAttribute("aria-current", "page");
			return;
		}
		link.removeAttribute("aria-current");
	});
	document.title = `${ROUTES[route].title} | ${APP_NAME}`;
}

/**
 * Moves focus and scroll position to the route target.
 * @param {string} route - Current route.
 */
function showTarget(route) {
	const target = document.getElementById(route);
	if (target) {
		target.scrollIntoView();
	}
	const scope = target ?? document.getElementById(`view-${ROUTES[route].view}`);
	const heading = scope.querySelector("h1, h2");
	heading.tabIndex = -1;
	heading.focus({ preventScroll: true });
}

/**
 * Checks whether a guard keeps the view closed.
 * @param {string} view - View name.
 * @returns {boolean} True if the view must not open.
 */
function isBlocked(view) {
	return guards.has(view) && !guards.get(view)();
}

/**
 * Opens a known route and updates navigation, focus and scroll position.
 * @param {string} route - Route name.
 */
function openRoute(route) {
	const { view } = ROUTES[route];
	if (view !== currentView || route === view) {
		showView(view);
	}
	updateNavigation(route);
	showTarget(route);
}

/** Reads the hash and opens the matching view. Unknown hashes keep the view. */
function handleHashChange() {
	const route = window.location.hash.slice(1) || DEFAULT_VIEW;
	if (!Object.hasOwn(ROUTES, route)) {
		return;
	}
	if (isBlocked(ROUTES[route].view)) {
		replaceRoute(DEFAULT_VIEW);
		return;
	}
	openRoute(route);
}

/** Starts hash based navigation. */
export function initRouter() {
	window.addEventListener("hashchange", handleHashChange);
	initPager(document.getElementById(`view-${DEFAULT_VIEW}`));
	if (window.location.hash) {
		handleHashChange();
	}
}
