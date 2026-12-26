/** Error with a code that maps to a message in IMPORT_ERRORS. */
export class ImportError extends Error {
	/**
	 * @param {string} code - Key of IMPORT_ERRORS.
	 */
	constructor(code) {
		super(code);
		this.name = "ImportError";
		this.code = code;
	}
}
