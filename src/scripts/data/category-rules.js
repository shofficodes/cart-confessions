export const UNKNOWN_CATEGORY = "Nicht zugeordnet";
export const DIGITAL_CATEGORY = "Digitale Inhalte";
export const BOOK_CATEGORY = "Bücher";

/** Categories for the values of Amazon's "Department" column, in lower case. */
export const DEPARTMENT_CATEGORIES = {
	Elektronik: [
		"camera",
		"electronics",
		"personal computers",
		"wireless phone",
		"wireless phone accessory",
	],
	"Haushalt & Küche": ["furniture", "home", "kitchen", "major appliances"],
	Bücher: [
		"board book",
		"gebundene ausgabe",
		"hardcover",
		"mass market paperback",
		"paperback",
		"perfect paperback",
		"sheet music",
		"spiral-bound",
		"taschenbuch",
		"taschenbuch bunko",
		"taschenbuch für den massenmarkt",
		"taschenbuchformat",
		"unbekannter einband",
	],
	"Drogerie & Körperpflege": ["beauty", "health and beauty", "personal care"],
	Kleidung: ["accessory", "apparel", "jewelry", "luggage", "shoes", "sports apparel", "watch"],
	"Musik & Filme": ["audio cd", "blu-ray", "dvd", "music", "musical instruments", "vinyl"],
	"Spielzeug & Games": ["console", "toy", "video game"],
	Baby: ["baby product"],
	"Baumarkt & Garten": ["lawn & patio", "tools & hardware", "tools & home improvement", "werkzeug"],
	"Büro & Schreibwaren": ["office product"],
	"Sport & Freizeit": ["sports"],
	Lebensmittel: ["grocery", "wine"],
	"Auto & Motorrad": ["automotive"],
	Tierbedarf: ["pet products"],
	Sonstiges: ["misc."],
};

/**
 * Keywords for products without department, in lower case. The first matching rule wins, so
 * specific rules come first. "words" must match whole words, "parts" match inside of words and
 * can contain regular expressions. Words that often name an accessory or a target group are left
 * out, because no category is better than a wrong one.
 */
export const KEYWORD_RULES = [
	{
		category: "Bücher",
		words: ["roman", "buch", "ratgeber"],
		parts: ["taschenbuch", "kochbuch", "hörbuch", "gebundene ausgabe", "bilderbuch"],
	},
	{
		category: "Musik & Filme",
		words: ["vinyl", "lp"],
		parts: ["blu-ray", "audio cd"],
	},
	{
		category: "Tierbedarf",
		words: ["hund", "hunde"],
		parts: ["hundefutter", "katzenfutter", "katzenstreu", "hundeleine", "hundebett"],
	},
	{
		category: "Baby",
		words: ["babys", "schnuller"],
		parts: ["windel", "babyflasche", "kinderwagen", "wickeltasche", "wickelunterlage"],
	},
	{
		category: "Elektronik",
		words: ["usb", "usb-c", "hdmi", "ssd", "iphone", "ipad", "samsung", "bluetooth", "pc"],
		parts: [
			"kabel(?!los|bind)",
			"ladegerät",
			"kopfhörer",
			"netzteil",
			"adapter",
			"lautsprecher",
			"smartphone",
			"tastatur",
			"festplatte",
			"speicherkarte",
			"schutzfolie",
			"handyhülle",
			"batterie",
		],
	},
	{
		category: "Spielzeug & Games",
		words: ["lego", "duplo", "playmobil", "puzzle", "nintendo", "playstation"],
		parts: ["spielzeug", "brettspiel", "kartenspiel", "gesellschaftsspiel", "kuscheltier"],
	},
	{
		category: "Auto & Motorrad",
		words: ["kfz", "pkw", "motorrad"],
		parts: ["scheibenwischer", "motoröl"],
	},
	{
		category: "Büro & Schreibwaren",
		words: ["ordner", "stifte", "din a4", "toner"],
		parts: [
			"druckerpatrone",
			"kugelschreiber",
			"notizbuch",
			"briefumschl",
			"etiketten",
			"textmarker",
		],
	},
	{
		category: "Drogerie & Körperpflege",
		words: ["creme", "serum", "vitamin", "kapseln", "tabletten", "parfum", "rasierer", "deo"],
		parts: [
			"shampoo",
			"zahnbürste",
			"zahnpasta",
			"duschgel",
			"deodorant",
			"kosmetik",
			"make-up",
			"hautpflege",
			"sonnencreme",
			"nahrungsergänzung",
		],
	},
	{
		category: "Lebensmittel",
		words: ["schokolade", "nudeln"],
		parts: ["kaffeebohnen", "gewürz", "süßigkeit"],
	},
	{
		category: "Haushalt & Küche",
		words: ["küche", "topf", "regal"],
		parts: [
			"pfanne",
			"küchen",
			"backform",
			"staubsauger",
			"bettwäsche",
			"handtuch",
			"spülmaschine",
			"vorhang",
			"kissen",
			"müllbeutel",
			"tasse(?!n?halter)",
		],
	},
	{
		category: "Baumarkt & Garten",
		words: ["bosch", "makita", "dübel"],
		parts: [
			"schraubendreher",
			"bohrer",
			"werkzeugkoffer",
			"gartenschlauch",
			"klebeband",
			"leuchtmittel",
		],
	},
	{
		category: "Sport & Freizeit",
		words: ["yogamatte"],
		parts: ["hantel", "luftpumpe"],
	},
	{
		category: "Kleidung",
		words: ["damen", "herren", "hose", "jacke", "schuhe", "kleid"],
		parts: ["t-shirt", "socken", "pullover", "hoodie", "sneaker", "unterwäsche"],
	},
];
