import { renderPager } from "../templates/render-pager.js";

const PAGER = document.querySelector(".js_pager");

let activeView = null;
let panes = [];

/**
 * Returns the index of the visible pane.
 * @returns {number} Pane index.
 */
function getPaneIndex() {
	return Math.round(activeView.scrollLeft / Math.max(1, activeView.clientWidth));
}

/** Marks the current tab and disables arrows at both ends. */
function updatePager() {
	if (panes.length === 0) {
		return;
	}
	const current = getPaneIndex();
	PAGER.querySelectorAll("[data-pane-index]").forEach((tab, index) => {
		tab.setAttribute("aria-current", String(index === current));
	});
	PAGER.querySelector('[data-direction="previous"]').disabled = current === 0;
	PAGER.querySelector('[data-direction="next"]').disabled = current === panes.length - 1;
}

/**
 * Scrolls to a pane.
 * @param {number} index - Pane index.
 */
function showPane(index) {
	activeView.scrollTo({ left: index * activeView.clientWidth });
}

/**
 * Handles clicks on tabs and arrows.
 * @param {MouseEvent} event - Click event.
 */
function handlePagerClick(event) {
	const button = event.target.closest("button");
	if (!button) {
		return;
	}
	const { paneIndex, direction } = button.dataset;
	const step = direction === "next" ? 1 : -1;
	showPane(direction ? getPaneIndex() + step : Number(paneIndex));
}

/**
 * Connects the pager with the panes of a view.
 * @param {HTMLElement} view - Visible view.
 */
export function initPager(view) {
	activeView?.removeEventListener("scroll", updatePager);
	activeView = view;
	panes = [...view.querySelectorAll("[data-pane]")];
	PAGER.innerHTML = panes.length > 1 ? renderPager(panes.map((pane) => pane.dataset.pane)) : "";
	if (panes.length <= 1) {
		panes = [];
	}
	activeView.addEventListener("scroll", updatePager, { passive: true });
	updatePager();
}

PAGER.addEventListener("click", handlePagerClick);
window.addEventListener("resize", updatePager);
