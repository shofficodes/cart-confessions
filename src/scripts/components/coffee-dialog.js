import { SUPPORT_LIMITS, SUPPORT_LINK } from "../config.js";
import { formatMoney, formatRoundMoney } from "../utils/format-money.js";
import { getSupportUrl, isSupportLink, parseSupportAmount } from "../utils/support-link.js";

const DIALOG = document.querySelector(".js_coffee_dialog");
const AMOUNTS = DIALOG.querySelector(".js_coffee_amounts");
const CUSTOM_AMOUNT = DIALOG.querySelector(".js_coffee_custom");
const ERROR = DIALOG.querySelector(".js_coffee_error");
const LINK = DIALOG.querySelector(".js_coffee_link");
const LABEL = DIALOG.querySelector(".js_coffee_label");
const PRESETS = [...AMOUNTS.querySelectorAll("button")];
const DEFAULT_PRESET = PRESETS.find((button) => button.getAttribute("aria-pressed") === "true");

const CURRENCY = "EUR";
const [MIN_TEXT, MAX_TEXT] = [SUPPORT_LIMITS.min, SUPPORT_LIMITS.max].map((cents) =>
	formatRoundMoney(cents, CURRENCY),
);
const AMOUNT_ERROR = `Bitte gib einen Betrag von ${MIN_TEXT} bis ${MAX_TEXT} ein, z.\u00a0B. 7,50.`;

/**
 * Updates the link to the payment page. Without a valid amount there is no address to open.
 * @param {number|null} cents - Chosen amount.
 */
function updateLink(cents) {
	if (cents === null) {
		LINK.removeAttribute("href");
		LABEL.textContent = "Weiter zu Stripe";
		return;
	}
	LINK.href = getSupportUrl(SUPPORT_LINK, cents);
	LABEL.textContent = `${formatMoney(cents, CURRENCY)} über Stripe bezahlen`;
}

/**
 * Marks the chosen button.
 * @param {HTMLButtonElement|null} preset - Button, null for a custom amount.
 */
function updatePresets(preset) {
	PRESETS.forEach((button) => button.setAttribute("aria-pressed", String(button === preset)));
}

/**
 * Shows or removes the message below the custom amount.
 * @param {boolean} isInvalid - True if the typed amount cannot be used.
 */
function updateError(isInvalid) {
	ERROR.textContent = isInvalid ? AMOUNT_ERROR : "";
	CUSTOM_AMOUNT.setAttribute("aria-invalid", String(isInvalid));
}

/**
 * Selects one of the given amounts.
 * @param {HTMLButtonElement} preset - Button with the amount in cents.
 */
function setPreset(preset) {
	CUSTOM_AMOUNT.value = "";
	updatePresets(preset);
	updateError(false);
	updateLink(Number(preset.value));
}

/**
 * Reacts to the buttons with amounts.
 * @param {MouseEvent} event - Click event.
 */
function handlePresetClick(event) {
	const preset = event.target.closest("button");
	if (preset) {
		setPreset(preset);
	}
}

/** Uses the typed amount. An empty field returns to the default amount. */
function handleCustomInput() {
	if (CUSTOM_AMOUNT.value.trim() === "") {
		setPreset(DEFAULT_PRESET);
		return;
	}
	const cents = parseSupportAmount(CUSTOM_AMOUNT.value, SUPPORT_LIMITS);
	updatePresets(null);
	updateError(cents === null);
	updateLink(cents);
}

/** Shows the payment options if a payment link is configured, otherwise the note stays. */
function initPayment() {
	if (!isSupportLink(SUPPORT_LINK)) {
		return;
	}
	document.querySelectorAll(".js_support_on").forEach((element) => (element.hidden = false));
	document.querySelectorAll(".js_support_off").forEach((element) => (element.hidden = true));
	AMOUNTS.addEventListener("click", handlePresetClick);
	CUSTOM_AMOUNT.addEventListener("input", handleCustomInput);
	setPreset(DEFAULT_PRESET);
}

/**
 * Closes the dialog on clicks outside of its content.
 * @param {MouseEvent} event - Click event on the dialog.
 */
function handleBackdropClick(event) {
	if (event.target === DIALOG) {
		DIALOG.close();
	}
}

/** Connects all buttons that open or close the support dialog. */
export function initCoffeeDialog() {
	initPayment();
	document.querySelectorAll(".js_coffee_open").forEach((button) => {
		button.addEventListener("click", () => DIALOG.showModal());
	});
	DIALOG.querySelector(".js_coffee_close").addEventListener("click", () => DIALOG.close());
	DIALOG.addEventListener("click", handleBackdropClick);
}
