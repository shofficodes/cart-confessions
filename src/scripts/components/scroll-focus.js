const AREAS = ".panel, .js_chart_scroller, .js_scroll_pane";

/** Makes areas focusable while they scroll, so that the keyboard reaches their whole content. */
export function updateScrollFocus() {
	document.querySelectorAll(AREAS).forEach((element) => {
		const { scrollWidth, clientWidth, scrollHeight, clientHeight } = element;
		const hasOverflow = scrollWidth > clientWidth || scrollHeight > clientHeight;
		if (hasOverflow && getComputedStyle(element).overflowY === "auto") {
			element.tabIndex = 0;
			return;
		}
		element.removeAttribute("tabindex");
	});
}

/** Repeats the check when the size of the window changes. */
export function initScrollFocus() {
	window.addEventListener("resize", updateScrollFocus);
	updateScrollFocus();
}
