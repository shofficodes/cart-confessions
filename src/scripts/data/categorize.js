import {
	BOOK_CATEGORY,
	DEPARTMENT_CATEGORIES,
	KEYWORD_RULES,
	UNKNOWN_CATEGORY,
} from "./category-rules.js";

const ISBN = /^\d{9}[\dX]$/;
const NO_LETTER_BEFORE = String.raw`(?<![\p{L}\p{N}])`;
const NO_LETTER_AFTER = String.raw`(?![\p{L}\p{N}])`;

const CATEGORY_BY_DEPARTMENT = new Map(
	Object.entries(DEPARTMENT_CATEGORIES).flatMap(([category, departments]) =>
		departments.map((department) => [department, category]),
	),
);

const PATTERNS = KEYWORD_RULES.map(({ category, words, parts }) => ({
	category,
	pattern: new RegExp(
		`${NO_LETTER_BEFORE}(?:${words.join("|")})${NO_LETTER_AFTER}|${parts.join("|")}`,
		"u",
	),
}));

/**
 * Assigns a category. Amazon's department wins over the ISBN, the ISBN over keywords.
 * @param {{department: string|null, asin: string|null, productName: string}} item - Order item.
 * @returns {{category: string, isEstimated: boolean}} Category. It is estimated if it is based on
 * keywords in the product name.
 */
export function getCategory({ department, asin, productName }) {
	const known = CATEGORY_BY_DEPARTMENT.get(department?.toLowerCase());
	if (known) {
		return { category: known, isEstimated: false };
	}
	if (ISBN.test(asin ?? "")) {
		return { category: BOOK_CATEGORY, isEstimated: false };
	}
	const name = productName.toLowerCase();
	const match = PATTERNS.find(({ pattern }) => pattern.test(name));
	return { category: match?.category ?? UNKNOWN_CATEGORY, isEstimated: match !== undefined };
}
