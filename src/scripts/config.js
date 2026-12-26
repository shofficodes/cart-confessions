export const APP_NAME = "Amazon Data Converter";

export const DEFAULT_VIEW = "start";

export const ROUTES = {
	start: { view: "start", title: "Amazon-Ausgaben auswerten" },
	guide: { view: "start", title: "Anleitung" },
	process: { view: "process", title: "Datei wird ausgewertet" },
	error: { view: "error", title: "Datei nicht lesbar" },
	dashboard: { view: "dashboard", title: "Übersicht deiner Ausgaben" },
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
		text: "ist weder eine ZIP- noch eine CSV-Datei. So findest du die richtige Datei:",
		reasons: [
			"Nimm die ZIP-Datei, die Amazon dir über den Download-Link geschickt hat.",
			"Oder nimm daraus die Bestellhistorie als CSV-Datei.",
			"Excel-Dateien (.xlsx) aus einer früheren Auswertung lassen sich nicht einlesen.",
		],
	},
};

export const INTERVALS = [
	{ id: "months", label: "Monate", title: "Ausgaben pro Monat" },
	{ id: "quarters", label: "Quartale", title: "Ausgaben pro Quartal" },
	{ id: "weeks", label: "Wochen", title: "Ausgaben pro Woche" },
	{ id: "years", label: "Jahre", title: "Ausgaben pro Jahr" },
];

export const ALL_YEARS = "all";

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
		text: "Nur die Bestellungen in einer Datei, z. B. für Numbers oder Google Sheets.",
		action: "CSV-Datei herunterladen",
	},
];

export const EXPORT_SHEETS = [
	{
		id: "orders",
		title: "Bestellungen",
		text: "Jede Bestellung einzeln, bereinigt",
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
	{ id: "times", title: "Einkaufszeiten", text: "Bestellungen nach Wochentag und Uhrzeit" },
	{ id: "rankings", title: "Top-Listen", text: "Häufigste und teuerste Artikel" },
];

export const EXPORT_COLUMNS = [
	"Datum",
	"Bestellnummer",
	"Artikel",
	"Kategorie",
	"Menge",
	"Einzelpreis",
	"Gesamt",
	"Status",
];

export const EXPORT_FILE_PREFIX = "amazon-ausgaben";
