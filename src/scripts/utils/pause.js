const MAX_BLOCKING_MS = 24;

/**
 * Creates a function that lets the browser handle clicks and repaint from time to time.
 * @returns {() => Promise<void>} Pauses if the last pause is too long ago.
 */
export function getPauseHandler() {
	let pausedAt = performance.now();
	return async () => {
		if (performance.now() - pausedAt > MAX_BLOCKING_MS) {
			await new Promise((resolve) => {
				setTimeout(resolve);
			});
			pausedAt = performance.now();
		}
	};
}
