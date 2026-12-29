const PATTERNS = [
	{ id: "ios", pattern: /iPhone|iPod|iPad/ },
	{ id: "android", pattern: /Android/ },
	{ id: "mac", pattern: /Macintosh/ },
];

/**
 * Guesses the device from the browser. An iPad presents itself as a Mac, but has a touchscreen.
 * @param {{userAgent: string, maxTouchPoints: number}} browser - Navigator of the browser.
 * @returns {string} Id of the device, "windows" if nothing else fits.
 */
export function getDevice({ userAgent, maxTouchPoints }) {
	const id = PATTERNS.find(({ pattern }) => pattern.test(userAgent))?.id ?? "windows";
	return id === "mac" && maxTouchPoints > 1 ? "ios" : id;
}
