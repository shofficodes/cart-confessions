const EMPTY_SESSION = {
	fileName: "",
	purchases: [],
	currencies: [],
	years: [],
	skippedRows: 0,
	filter: null,
};

const listeners = [];

let session = { ...EMPTY_SESSION };

/**
 * Returns the current session. It lives in memory only and ends with the page.
 * @returns {{fileName: string, purchases: object[], currencies: string[], years: string[],
 * skippedRows: number, filter: import("./select-purchases.js").Filter|null}} Current session.
 */
export function getSession() {
	return session;
}

/**
 * Merges new values into the session.
 * @param {object} changes - Session fields to replace.
 */
export function updateSession(changes) {
	session = { ...session, ...changes };
}

/**
 * Registers a callback that removes imported data from its own part of the page.
 * @param {() => void} listener - Runs after the session was emptied.
 */
export function handleSessionEnd(listener) {
	listeners.push(listener);
}

/** Drops all imported data, also from hidden views, so that the browser can free the memory. */
export function deleteSession() {
	session = { ...EMPTY_SESSION };
	listeners.forEach((listener) => listener());
}
