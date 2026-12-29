/** Page of Amazon on which customers request a copy of their data. */
export const REQUEST_URL = "https://www.amazon.de/hz/privacy-central/data-requests/preview.html";

/** Devices with different steps. iPhone and iPad share all steps, Android phones and tablets too. */
export const DEVICES = [
	{ id: "ios", label: "iPhone oder iPad" },
	{ id: "android", label: "Android" },
	{ id: "windows", label: "Windows" },
	{ id: "mac", label: "Mac" },
];

export const WAYS = [
	{ id: "browser", label: "Im Browser" },
	{ id: "app", label: "In der Amazon-App" },
];

const COMPUTERS = ["windows", "mac"];

const WAY_NOTES = {
	browser:
		"Das ist der einfachste Weg. Der Browser ist das Programm, mit dem du gerade diese Seite liest. Du brauchst nichts zu installieren.",
	app: "Für alle, die Amazon sonst nur über die App nutzen. Dieser Weg hat ein paar Schritte mehr.",
	computer:
		"Am Computer machst du alles im Browser. Das ist das Programm, mit dem du gerade diese Seite liest.",
};

/** What happens with the file on each device: saving, finding and choosing it. */
const FILE_TEXTS = {
	ios: {
		save: "Tippe in der E-Mail auf den Link und danach auf den Knopf zum Herunterladen. Fragt dein Gerät, ob du die Datei laden möchtest, tippe auf „Laden“.",
		find: "Die Datei liegt jetzt in der App „Dateien“ im Ordner „Downloads“. Das Symbol der App ist ein blauer Ordner. Du musst die Datei dort nicht öffnen.",
		choose:
			"Tippe hier auf „Datei auswählen“. Erscheint ein kleines Menü, tippe noch einmal auf den Eintrag mit „Datei“. Tippe dann auf „Downloads“ und auf die Datei von Amazon.",
		missing:
			"Kein Ordner „Downloads“ zu sehen? Tippe unten auf „Entdecken“, dann auf „iCloud Drive“ oder „Auf meinem iPhone“ beziehungsweise „Auf meinem iPad“.",
	},
	android: {
		save: "Tippe in der E-Mail auf den Link und danach auf den Knopf zum Herunterladen. Fragt dein Gerät nach, tippe auf „Herunterladen“.",
		find: "Die Datei liegt jetzt im Ordner „Downloads“. Du findest ihn in der App „Dateien“, „Files“ oder bei Samsung „Eigene Dateien“. Du musst sie dort nicht öffnen.",
		choose:
			"Tippe hier auf „Datei auswählen“. Es öffnet sich eine Liste mit Dateien. Tippe auf die Datei von Amazon.",
		missing:
			"Die Datei ist nicht zu sehen? Tippe oben links auf die drei Striche und dann auf „Downloads“.",
	},
	windows: {
		save: "Klicke in der E-Mail auf den Link und danach auf den Knopf zum Herunterladen.",
		find: "Die Datei liegt jetzt im Ordner „Downloads“. Du öffnest ihn über das gelbe Ordner-Symbol in der Leiste am unteren Bildschirmrand. Klicke dann links auf „Downloads“. Du musst die Datei nicht öffnen oder entpacken.",
		choose:
			"Klicke hier auf „Datei auswählen“. Ein Fenster geht auf. Klicke links auf „Downloads“, dann auf die Datei von Amazon und unten rechts auf „Öffnen“.",
	},
	mac: {
		save: "Klicke in der E-Mail auf den Link und danach auf den Knopf zum Herunterladen. Fragt Safari nach, klicke auf „Erlauben“.",
		find: "Die Datei liegt jetzt im Ordner „Downloads“. Du öffnest ihn über das blau-weiße Gesicht in der Leiste am Bildschirmrand (Finder). Klicke dann links auf „Downloads“. Liegt dort statt der Datei ein Ordner, ist das auch in Ordnung.",
		choose:
			"Klicke hier auf „Datei auswählen“ oder, wenn du einen Ordner hast, auf „Ordner auswählen“. Klicke links auf „Downloads“, dann auf die Datei oder den Ordner von Amazon und bestätige unten rechts.",
	},
};

/** Way through the account if the direct link does not work. */
const DETOURS = {
	computer: [
		"Öffne die Seite amazon.de und melde dich an.",
		"Zeige oben rechts mit der Maus auf „Konto und Listen“. Nicht klicken, nur darauf zeigen.",
		"Ein Fenster klappt auf. Klicke darin auf „Mein Konto“.",
		"Rolle die Seite fast bis ganz nach unten, bis du „Deine Daten verwalten“ siehst.",
		"Klicke dort auf „Deine Daten anfordern“.",
	],
	mobile: [
		"Öffne die Seite amazon.de und melde dich an.",
		"Tippe auf das Symbol mit der kleinen Person und dann auf „Mein Konto“.",
		"Wische fast bis ganz nach unten, bis du „Deine Daten verwalten“ siehst.",
		"Tippe dort auf „Deine Daten anfordern“.",
	],
};

const LOGIN_STEP = {
	title: "Bei Amazon anmelden",
	text: "Gib deine E-Mail-Adresse oder Handynummer ein und danach dein Amazon-Passwort. Es sind dieselben Daten wie beim Einkaufen. Fragt Amazon nicht danach, bist du schon angemeldet.",
	hint: "Schickt dir Amazon einen Zahlencode aufs Handy oder per E-Mail, tippe ihn ab. Dein Passwort sieht nur Amazon, diese Seite hier nicht.",
};

const APP_START = {
	title: "Amazon-App öffnen",
	text: "Öffne die App, mit der du sonst bei Amazon einkaufst. Melde dich an, falls sie danach fragt.",
};

/** Way to the account in the app. The bar at the bottom differs between the systems. */
const APP_ACCOUNT_STEPS = {
	ios: [
		{
			title: "Unten auf „Du“ tippen",
			text: "Ganz unten in der App ist eine Leiste mit Symbolen. Tippe auf das zweite von links. Es zeigt eine kleine Person, darunter steht „Du“.",
		},
		{
			title: "Auf „Konto“ tippen",
			text: "Suche auf dieser Seite „Konto“ oder „Mein Konto“ und tippe darauf.",
		},
	],
	android: [
		{
			title: "Unten auf die kleine Person tippen",
			text: "Ganz unten in der App ist eine Leiste mit Symbolen. Tippe auf die kleine Person. Oft steht „Du“ darunter.",
			hint: "Keine Person zu sehen? Tippe unten rechts auf die drei waagerechten Striche: ≡.",
		},
		{
			title: "Auf „Konto“ tippen",
			text: "Suche auf dieser Seite „Konto“ oder „Mein Konto“ und tippe darauf. Wische nach unten, falls du es nicht gleich siehst.",
		},
	],
};

/** Way from the account to the request page. */
const APP_STEPS = [
	{
		title: "„Deine Daten verwalten“ suchen",
		text: "Jetzt kommt eine lange Liste. Wische fast bis ganz nach unten, bis du „Deine Daten verwalten“ siehst.",
		hint: "Dieser Punkt ist gut versteckt. Wische ruhig bis zum Ende und dann ein kleines Stück zurück.",
	},
	{
		title: "Auf „Deine Daten anfordern“ tippen",
		text: "Tippe dort auf „Deine Daten anfordern“. Tippe nicht auf „Mein Amazon-Konto schließen“, das löscht dein Konto.",
		hint: "Du findest den Punkt nicht? Wähle ganz oben in dieser Anleitung „Im Browser“. Dort bringt dich ein Knopf direkt hin.",
	},
];

/** Steps on the request page. {click} stands for the word that fits the device. */
const REQUEST_STEPS = [
	{
		title: "Prüfen, ob du richtig bist",
		text: "Oben auf der Seite muss „Deine Daten anfordern“ stehen.",
		hint: "Siehst du stattdessen deine letzten Einkäufe, bist du falsch. Unter „Meine Bestellungen“ kannst du keine Daten anfordern.",
	},
	{
		title: "Bestellungen auswählen",
		text: "Auf der Seite ist ein Feld, das eine Liste öffnet. {Click} darauf. Wähle in der Liste den Eintrag mit dem Wort „Bestellungen“.",
		hint: "Nicht gefunden? Nimm ganz unten in der Liste den Eintrag für alle Daten. Das klappt genauso, dauert aber oft länger.",
	},
	{
		title: "Anfrage abschicken",
		text: "{Click} auf den Knopf unter der Liste, um die Anfrage abzuschicken. Amazon sagt dir dann, dass du eine E-Mail bekommst.",
	},
	{
		title: "Erste E-Mail öffnen und bestätigen",
		text: "Öffne dein E-Mail-Postfach. Dort liegt eine E-Mail von Amazon. Öffne sie und {click} auf den Link zum Bestätigen. Mach das am besten sofort, sonst verfällt die Anfrage.",
		hint: "Keine E-Mail da? Warte ein paar Minuten und schau auch im Ordner „Spam“ oder „Werbung“. Sie geht an die Adresse, mit der du bei Amazon angemeldet bist.",
	},
	{
		title: "Warten",
		text: "Jetzt sammelt Amazon deine Daten. Oft dauert das ein paar Stunden oder Tage, höchstens etwa einen Monat. Du musst nichts tun und kannst alles schließen.",
		hint: "Speichere diese Seite vorher als Lesezeichen oder schreib dir die Adresse auf, damit du sie wiederfindest.",
	},
];

/**
 * Lists the steps that lead to the request page in the browser.
 * @param {boolean} isComputer - Whether the device is a computer.
 * @returns {object[]} Steps.
 */
function getBrowserSteps(isComputer) {
	const start = {
		title: "Seite bei Amazon öffnen",
		text: "{Click} auf den blauen Knopf. Er bringt dich direkt zur richtigen Seite. Diese Anleitung bleibt im anderen Tab offen.",
		link: REQUEST_URL,
		detour: DETOURS[isComputer ? "computer" : "mobile"],
	};
	const appHint =
		"Öffnet sich die Amazon-App statt der Seite? Das ist nicht schlimm. Zeigt sie nicht „Deine Daten anfordern“, wähle hier oben „In der Amazon-App“.";
	return [isComputer ? start : { ...start, hint: appHint }, LOGIN_STEP];
}

/**
 * Lists the steps that lead to the request page in the app of Amazon.
 * @param {"ios"|"android"} device - Id of DEVICES.
 * @returns {object[]} Steps.
 */
function getAppSteps(device) {
	return [APP_START, ...APP_ACCOUNT_STEPS[device], ...APP_STEPS];
}

/**
 * Lists the steps from the second email to the result.
 * @param {{save: string, find: string, choose: string, missing?: string}} texts - Texts for the
 * device.
 * @returns {object[]} Steps.
 */
function getFileSteps({ save, find, choose, missing }) {
	const name =
		"Siehst du mehrere Dateien, brauchst du die mit „Orders“ im Namen. Das heißt Bestellungen.";
	return [
		{ title: "Zweite E-Mail öffnen und Datei herunterladen", text: save, hint: name },
		{ title: "Merken, wo die Datei liegt", text: find },
		{ title: "Datei hier auswählen", text: `Öffne wieder diese Seite. ${choose}`, hint: missing },
	];
}

/**
 * Inserts the word that fits the device.
 * @param {object} step - Step with placeholders in its text.
 * @param {boolean} isComputer - Whether the device is a computer.
 * @returns {object} Step without placeholders.
 */
function getStep(step, isComputer) {
	const [upper, lower] = isComputer ? ["Klicke", "klicke"] : ["Tippe", "tippe"];
	const text = step.text.replaceAll("{Click}", upper).replaceAll("{click}", lower);
	return { ...step, text };
}

/**
 * Tells whether a device has no app of Amazon.
 * @param {string} device - Id of DEVICES.
 * @returns {boolean} True for computers.
 */
export function isComputerDevice(device) {
	return COMPUTERS.includes(device);
}

/**
 * Builds the instructions for requesting the data.
 * @param {string} device - Id of DEVICES.
 * @param {string} way - Id of WAYS, without effect on computers.
 * @returns {{note: string, steps: {title: string, text: string, hint?: string, link?: string,
 * detour?: string[]}[]}} Short explanation and steps.
 */
export function getRequestGuide(device, way) {
	const isComputer = isComputerDevice(device);
	const isApp = !isComputer && way === "app";
	const steps = [
		...(isApp ? getAppSteps(device) : getBrowserSteps(isComputer)),
		...REQUEST_STEPS,
		...getFileSteps(FILE_TEXTS[device]),
	];
	return {
		note: WAY_NOTES[isComputer ? "computer" : way],
		steps: steps.map((step) => getStep(step, isComputer)),
	};
}
