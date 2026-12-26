import assert from "node:assert/strict";
import { test } from "node:test";

import { getCategory } from "../scripts/data/categorize.js";
import {
	DEPARTMENT_CATEGORIES,
	KEYWORD_RULES,
	UNKNOWN_CATEGORY,
} from "../scripts/data/category-rules.js";

/**
 * Categorizes an invented product.
 * @param {string} productName - Product name.
 * @param {object} [item] - Department and ASIN.
 * @returns {{category: string, isEstimated: boolean}} Category.
 */
function categorize(productName, item) {
	return getCategory({ productName, department: null, asin: "B000000001", ...item });
}

test("prefers Amazon's department", () => {
	const item = { department: "Kitchen", asin: "3000000000" };
	assert.deepEqual(categorize("USB Kabel", item), {
		category: "Haushalt & Küche",
		isEstimated: false,
	});
});

test("recognizes books by their ISBN", () => {
	const expected = { category: "Bücher", isEstimated: false };
	assert.deepEqual(categorize("USB Kabel", { asin: "3000000000" }), expected);
	assert.deepEqual(categorize("Titel", { asin: "300000000X" }), expected);
});

test("estimates the category from keywords", () => {
	assert.deepEqual(categorize("Bluetooth-Kopfhörer"), {
		category: "Elektronik",
		isEstimated: true,
	});
	assert.equal(categorize("Gusseisenpfanne 28 cm").category, "Haushalt & Küche");
});

test("does not match short words inside of other words", () => {
	assert.equal(categorize("Teebaumöl Theorem CDU").category, UNKNOWN_CATEGORY);
});

test("does not guess without a match", () => {
	assert.deepEqual(categorize("Xyz 3000", { department: "Something new" }), {
		category: UNKNOWN_CATEGORY,
		isEstimated: false,
	});
});

test("uses known categories and lower case in all rules", () => {
	const categories = Object.keys(DEPARTMENT_CATEGORIES);
	const terms = KEYWORD_RULES.flatMap(({ words, parts }) => [...words, ...parts]);
	const departments = Object.values(DEPARTMENT_CATEGORIES).flat();
	assert.ok(KEYWORD_RULES.every(({ category }) => categories.includes(category)));
	assert.deepEqual(
		[...terms, ...departments].filter((term) => term !== term.toLowerCase()),
		[],
	);
	assert.equal(new Set(departments).size, departments.length);
});
