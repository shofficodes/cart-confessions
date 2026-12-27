import assert from "node:assert/strict";
import { test } from "node:test";

import { SUPPORT_LIMITS, SUPPORT_LINK } from "../scripts/config.js";
import { getSupportUrl, isSupportLink, parseSupportAmount } from "../scripts/utils/support-link.js";

const LINK = "https://buy.stripe.com/example";

test("the configured link is empty or a live payment link", () => {
	assert.ok(SUPPORT_LINK === "" || isSupportLink(SUPPORT_LINK));
	assert.doesNotMatch(SUPPORT_LINK, /\/test_/);
});

test("only payment pages of Stripe are accepted", () => {
	const links = ["", "https://buy.stripe.com/", "http://buy.stripe.com/a", "javascript:alert(1)"];
	const imitations = [
		"https://buy.stripe.com.example.org/a",
		"https://example.org/buy.stripe.com/a",
	];
	assert.equal(isSupportLink(LINK), true);
	[...links, ...imitations].forEach((link) => assert.equal(isSupportLink(link), false, link));
});

test("reads amounts in German and English notation", () => {
	const texts = ["7,50", "7.5", " 5 € ", "3", "100,00"];
	const amounts = texts.map((text) => parseSupportAmount(text, SUPPORT_LIMITS));
	assert.deepEqual(amounts, [750, 750, 500, 300, 10000]);
});

test("refuses invalid amounts and amounts outside of the limits", () => {
	["", "0", "2,99", "100,01", "-5", "5,555", "1.000", "fünf", "5&x=1", "1e2"].forEach((text) =>
		assert.equal(parseSupportAmount(text, SUPPORT_LIMITS), null, text),
	);
});

test("the address contains the amount and the language only", () => {
	assert.equal(getSupportUrl(LINK, 750), `${LINK}?prefilled_amount=750&locale=de`);
	assert.equal(getSupportUrl(`${LINK}?a=1`, 300), `${LINK}?prefilled_amount=300&locale=de`);
});
