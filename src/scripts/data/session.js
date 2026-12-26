const EMPTY_SESSION = { fileName: "", purchases: [], years: [], dashboard: null };

let session = { ...EMPTY_SESSION };

/**
 * Returns the current session. It lives in memory only and ends with the page.
 * @returns {{fileName: string, purchases: object[], years: string[],
 * dashboard: object|null}} Current session.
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

/** Drops all imported data so that it can be garbage collected. */
export function deleteSession() {
	session = { ...EMPTY_SESSION };
}
