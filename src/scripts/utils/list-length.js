/** Button that shortens a list. */
export const LESS_BUTTON = { action: "less", text: "Weniger anzeigen" };

/**
 * Lists the possible changes of a shortened list.
 * @param {{length: number, total: number, short: number, step: number}} limits - Current number of
 * entries, number of all entries, number at the start and number of entries per click.
 * @returns {{action: string, text: string}[]} Buttons.
 */
export function getLengthButtons({ length, total, short, step }) {
	const next = Math.min(step, total - length);
	return [
		...(next > 0 ? [{ action: "more", text: `${next} mehr anzeigen` }] : []),
		...(length > short ? [LESS_BUTTON] : []),
	];
}
