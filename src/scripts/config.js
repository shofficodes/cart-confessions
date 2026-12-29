export const APP_NAME = "Cart Confessions";

/**
 * Public Stripe Payment Link such as "https://buy.stripe.com/…" on which customers choose what to
 * pay in euros. Payments are switched off while it is empty.
 */
export const SUPPORT_LINK = "https://buy.stripe.com/4gM3cve2AgpX0y1bcRfEk00";

/** Smallest and largest amount in cents. The Payment Link needs the same limits. */
export const SUPPORT_LIMITS = { min: 300, max: 10000 };

export const DEFAULT_VIEW = "start";

export const ROUTES = {
	start: { view: "start", title: "Amazon-Ausgaben auswerten" },
	guide: { view: "start", title: "Anleitung" },
	process: { view: "process", title: "Datei wird ausgewertet" },
	error: { view: "error", title: "Datei nicht lesbar" },
	dashboard: { view: "dashboard", title: "Übersicht deiner Ausgaben" },
	orders: { view: "orders", title: "Alle Bestellungen" },
	items: { view: "items", title: "Alle Artikel" },
	export: { view: "export", title: "Daten exportieren" },
	privacy: { view: "privacy", title: "Datenschutz" },
	imprint: { view: "privacy", title: "Impressum" },
};

export const ACCEPTED_EXTENSIONS = [".zip", ".csv"];

export const PROCESS_STEPS = [
	"Datei öffnen",
	"Bestellungen erkennen",
	"Stornos und Erstattungen bereinigen",
	"Monate, Wochen und Jahre berechnen",
	"Diagramme erstellen",
];

export const IMPORT_ERRORS = {
	wrongType: {
		title: "Dieses Dateiformat passt nicht",
		text: "ist weder eine ZIP- noch eine CSV-Datei. So findest du die richtigen Daten:",
		reasons: [
			"Nimm die ZIP-Datei, die Amazon dir über den Download-Link geschickt hat.",
			"Oder nimm den entpackten Ordner oder daraus die Bestellhistorie als CSV-Datei.",
			"Excel-Dateien (.xlsx) aus einer früheren Auswertung lassen sich nicht einlesen.",
		],
	},
	emptyFile: {
		title: "Diese Datei ist leer",
		text: "hat keinen Inhalt. Das kannst du versuchen:",
		reasons: [
			"Lade die Datei noch einmal über den Link in der E-Mail von Amazon herunter.",
			"Warte, bis der Download vollständig abgeschlossen ist.",
		],
	},
	damagedZip: {
		title: "Diese ZIP-Datei ist beschädigt",
		text: "lässt sich nicht vollständig öffnen. Das kannst du versuchen:",
		reasons: [
			"Lade die Datei noch einmal herunter. Oft wurde der Download unterbrochen.",
			"Nimm die Originaldatei von Amazon, nicht eine selbst neu gepackte.",
		],
	},
	unsupportedZip: {
		title: "Diese ZIP-Datei lässt sich nicht entpacken",
		text: "verwendet ein Packverfahren, das der Browser nicht beherrscht. Das hilft:",
		reasons: [
			"Nimm die Originaldatei von Amazon, nicht eine selbst neu gepackte.",
			"Oder entpacke sie selbst und wähle die Bestellhistorie als CSV-Datei.",
		],
	},
	encryptedZip: {
		title: "Diese ZIP-Datei ist mit einem Passwort geschützt",
		text: "kann nur ohne Passwort gelesen werden. Das hilft:",
		reasons: [
			"Nimm die Originaldatei von Amazon. Sie hat kein Passwort.",
			"Oder entpacke sie selbst und wähle die Bestellhistorie als CSV-Datei.",
		],
	},
	damagedCsv: {
		title: "Diese Bestellhistorie ist unvollständig",
		text: "endet mitten in einem Eintrag. Das kannst du versuchen:",
		reasons: [
			"Nimm die Originaldatei von Amazon und nicht eine bearbeitete Fassung.",
			"Lade den Export noch einmal herunter.",
		],
	},
	noOrders: {
		title: "Keine Bestellhistorie gefunden",
		text: "enthält keine Bestellungen, die sich auswerten lassen. Mögliche Gründe:",
		reasons: [
			"Bei der Anfrage wurde nur ein Teil deiner Daten ausgewählt. Du brauchst „Deine Bestellungen“ oder alle Daten.",
			"Amazon hat mehrere ZIP-Dateien geschickt und die Bestellungen stehen in einer anderen.",
			"Du hast eine andere CSV-Datei oder einen anderen Ordner gewählt. Die richtige Datei heißt meist „Order History.csv“.",
		],
	},
	emptyHistory: {
		title: "Keine lesbaren Bestellungen",
		text: "enthält eine Bestellhistorie, aber keine vollständige Bestellung. Mögliche Gründe:",
		reasons: [
			"In diesem Amazon-Konto wurde noch nichts bestellt.",
			"Die Datei wurde verändert, zum Beispiel in einem Tabellenprogramm.",
		],
	},
	tooLarge: {
		title: "Diese Datei ist zu groß",
		text: "überschreitet die Grenze, die deinen Browser vor Überlastung schützt. Das hilft:",
		reasons: [
			"Nimm die Originaldatei von Amazon.",
			"Oder entpacke sie selbst und wähle nur die Bestellhistorie als CSV-Datei.",
		],
	},
	unreadable: {
		title: "Diese Datei ließ sich nicht lesen",
		text: "konnte nicht verarbeitet werden. Das kannst du versuchen:",
		reasons: [
			"Prüfe, ob die Datei noch am selben Ort liegt und vollständig heruntergeladen ist.",
			"Aktualisiere deinen Browser. Nötig sind Chrome oder Edge 103, Firefox 113, Safari 16.4 oder neuer.",
			"Entpacke die ZIP-Datei selbst und wähle die Bestellhistorie als CSV-Datei.",
		],
	},
};

export const INTERVALS = [
	{ id: "months", label: "Monate", unit: "Monat", title: "Ausgaben pro Monat" },
	{ id: "quarters", label: "Quartale", unit: "Quartal", title: "Ausgaben pro Quartal" },
	{ id: "weeks", label: "Wochen", unit: "Woche", title: "Ausgaben pro Woche" },
	{ id: "years", label: "Jahre", unit: "Jahr", title: "Ausgaben pro Jahr" },
];

export const ALL_YEARS = "all";
export const CUSTOM_RANGE = "custom";

export const UNNAMED_PRODUCT = "Ohne Bezeichnung";
export const NO_MATCH_TEXT = "Keine Bestellungen in diesem Zeitraum.";
export const RANGE_ERROR = "Das erste Datum liegt nach dem zweiten. Bitte tausche die beiden Tage.";

export const NO_RECORD_TEXT = "Keine Treffer. Ändere die Suche oder setze die Filter zurück.";
export const INVALID_AMOUNT_ERROR = "Bitte gib Beträge wie 50 oder 19,99 ein.";
export const AMOUNT_RANGE_ERROR = "Der erste Betrag ist größer als der zweite.";

export const RECORD_SORTS = [
	{ id: "newest", label: "Neueste zuerst" },
	{ id: "oldest", label: "Älteste zuerst" },
	{ id: "highest", label: "Höchster Betrag" },
	{ id: "lowest", label: "Niedrigster Betrag" },
];

export const RECORD_STATES = [
	{ id: "bought", label: "Alle ohne Stornos" },
	{ id: "refunded", label: "Mit Erstattung" },
	{ id: "cancelled", label: "Storniert" },
	{ id: "digital", label: "Digital" },
];

export const EXPORT_FORMATS = [
	{
		id: "xlsx",
		title: "Excel (.xlsx)",
		text: "Ein Tabellenblatt pro Auswertung. Empfohlen.",
		action: "Excel-Datei herunterladen",
	},
	{
		id: "csv",
		title: "CSV (.csv)",
		text: "Nur die Bestellungen in einer Datei, z.\u00a0B. für Numbers oder Google Sheets.",
		action: "CSV-Datei herunterladen",
	},
];

export const EXPORT_SHEETS = [
	{
		id: "overview",
		title: "Übersicht",
		text: "Summen, Rechenweg und Hinweise",
		isLocked: true,
	},
	{
		id: "orders",
		title: "Bestellungen",
		text: "Jeder Artikel einzeln, ohne Stornos",
		isLocked: true,
	},
	{
		id: "refunds",
		title: "Erstattungen und Stornos",
		text: "Rücksendungen und stornierte Posten",
	},
	{ id: "months", title: "Monate", text: "Summe, Anzahl, Durchschnitt je Monat" },
	{ id: "quarters", title: "Quartale", text: "Summe, Anzahl, Durchschnitt je Quartal" },
	{ id: "weeks", title: "Wochen", text: "Summe und Anzahl je Kalenderwoche" },
	{ id: "years", title: "Jahre", text: "Summe, Anzahl, Veränderung zum Vorjahr" },
	{ id: "categories", title: "Kategorien", text: "Ausgaben je Kategorie und Anteil" },
	{ id: "weekdays", title: "Wochentage", text: "Summe, Anzahl, Durchschnitt je Wochentag" },
	{ id: "times", title: "Einkaufszeiten", text: "Bestellungen nach Wochentag und Uhrzeit" },
	{
		id: "rankings",
		title: "Top-Listen",
		text: "Häufigste und teuerste Artikel, größte Bestellungen",
	},
];

export const EXPORT_FILE_PREFIX = "amazon-ausgaben";
