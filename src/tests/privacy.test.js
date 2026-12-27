import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { getPurchases, loadPurchases } from "../scripts/data/build-purchases.js";
import {
	deleteSession,
	getSession,
	handleSessionEnd,
	updateSession,
} from "../scripts/data/session.js";
import { getCached } from "../scripts/utils/cache.js";
import { createRandomRecords } from "./helpers/create-records.js";

const ROOT = new URL("../../", import.meta.url);
const PAGE = readFileSync(new URL("index.html", ROOT), "utf8");
const STYLES = readAll("src/styles/", ".css");
const SCRIPTS = readAll("src/scripts/", ".js");

/**
 * Reads all files of a folder and its subfolders.
 * @param {string} folder - Path inside the project.
 * @param {string} extension - File extension.
 * @returns {string} Combined content.
 */
function readAll(folder, extension) {
	return readdirSync(new URL(folder, ROOT), { recursive: true })
		.filter((name) => name.endsWith(extension))
		.map((name) => readFileSync(new URL(`${folder}${name.replaceAll("\\", "/")}`, ROOT), "utf8"))
		.join("\n");
}

test("the code contains no way to send or store data", () => {
	const connections = /\bfetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeer/;
	assert.doesNotMatch(SCRIPTS, connections);
	assert.doesNotMatch(SCRIPTS, /localStorage|sessionStorage|indexedDB|document\.cookie|caches\./);
	assert.doesNotMatch(SCRIPTS, /console\.|pushState|replaceState|\beval\(|new Function/);
});

test("the page loads nothing from other servers", () => {
	const sources = [...PAGE.matchAll(/<(?!a\s|link rel="canonical")[^>]*\s(?:src|href)="([^"]*)"/g)];
	assert.ok(sources.length > 5);
	sources.forEach(([, url]) => assert.match(url, /^\.\//));
	assert.doesNotMatch(STYLES, /url\(["']?(?:https?:|\/\/)/);
});

test("the Content Security Policy blocks connections and inline code", () => {
	const [, policy] = PAGE.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/);
	["default-src", "connect-src", "worker-src", "object-src", "base-uri", "form-action"].forEach(
		(directive) => assert.ok(policy.includes(`${directive} 'none'`), directive),
	);
	assert.doesNotMatch(policy, /unsafe|\*|https?:|data:|blob:/);
	assert.doesNotMatch(PAGE, /\sstyle="|\son[a-z]+="|<script(?![^>]*\ssrc=)/);
});

test("deleting the session drops the data and informs every view", () => {
	let count = 0;
	handleSessionEnd(() => {
		count += getSession().purchases.length === 0 ? 1 : 0;
	});
	updateSession({ purchases: [{}], fileName: "export.zip", years: ["2025"], filter: {} });
	deleteSession();
	const { purchases, fileName, years, filter } = getSession();
	assert.deepEqual([purchases, fileName, years, filter, count], [[], "", [], null, 1]);
});

test("the calculation with pauses gives the same purchases", async () => {
	const { signal } = new AbortController();
	const purchases = await loadPurchases(createRandomRecords(3).records, signal);
	assert.deepEqual(purchases, getPurchases(createRandomRecords(3).records));
});

test("the calculation stops when aborted", async () => {
	const loading = loadPurchases(createRandomRecords(3).records, AbortSignal.abort());
	await assert.rejects(loading, { name: "AbortError" });
});

test("cached results belong to one list", () => {
	let count = 0;
	const getLength = getCached((records) => {
		count += 1;
		return records.length;
	});
	const list = [{}, {}];
	assert.deepEqual([getLength(list), getLength(list), getLength([{}])], [2, 2, 1]);
	assert.equal(count, 2);
});
