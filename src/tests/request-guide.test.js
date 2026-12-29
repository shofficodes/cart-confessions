import assert from "node:assert/strict";
import { test } from "node:test";

import {
	DEVICES,
	getRequestGuide,
	isComputerDevice,
	REQUEST_URL,
	WAYS,
} from "../scripts/data/request-guide.js";
import { renderRequestSteps } from "../scripts/templates/render-request-guide.js";
import { getDevice } from "../scripts/utils/detect-device.js";

test("every device and way has complete steps in its own wording", () => {
	for (const { id: device } of DEVICES) {
		for (const { id: way } of WAYS) {
			const { note, steps } = getRequestGuide(device, way);
			const text = steps.flatMap((step) => Object.values(step).flat()).join(" ");
			assert.ok(note.length > 0 && steps.length >= 10);
			assert.doesNotMatch(text, /undefined|[{}]/);
			assert.doesNotMatch(text, isComputerDevice(device) ? /\btippe (auf|in)/i : /klicke/i);
		}
	}
});

test("only the browser steps link to Amazon", () => {
	const browser = renderRequestSteps(getRequestGuide("ios", "browser").steps);
	assert.ok(browser.includes(`href="${REQUEST_URL}" target="_blank" rel="noopener noreferrer"`));
	assert.ok(browser.includes("<strong>„Deine Daten anfordern“</strong>"));
	assert.ok(!renderRequestSteps(getRequestGuide("android", "app").steps).includes("href"));
});

test("a computer has no app of Amazon", () => {
	assert.deepEqual(getRequestGuide("mac", "app"), getRequestGuide("mac", "browser"));
});

test("every device has its own steps", () => {
	const guides = DEVICES.map(({ id }) => JSON.stringify(getRequestGuide(id, "browser")));
	assert.equal(new Set(guides).size, DEVICES.length);
});

test("the device is guessed from the browser", () => {
	const agents = [
		["ios", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari", 5],
		["ios", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari", 5],
		["mac", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari", 0],
		["android", "Mozilla/5.0 (Linux; Android 10; K) Chrome/140 Mobile Safari", 5],
		["android", "Mozilla/5.0 (Linux; Android 10; K) Chrome/140 Safari", 5],
		["windows", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140", 10],
	];
	agents.forEach(([device, userAgent, maxTouchPoints]) =>
		assert.equal(getDevice({ userAgent, maxTouchPoints }), device),
	);
});

test("the way through the app fits the system", () => {
	const [ios, android] = ["ios", "android"].map((device) =>
		JSON.stringify(getRequestGuide(device, "app").steps),
	);
	assert.ok(ios.includes("zweite von links") && !ios.includes("≡"));
	assert.ok(android.includes("≡"));
});
