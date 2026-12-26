const FILE_TYPES = [
	{
		id: "orders",
		required: ["orderId", "orderedAt", "productName", "quantity", "currency", "total"],
		columns: {
			orderId: ["order id"],
			orderedAt: ["order date"],
			shippedAt: ["ship date"],
			productName: ["product name"],
			asin: ["asin"],
			department: ["department"],
			quantity: ["original quantity", "quantity"],
			currency: ["currency"],
			unitPrice: ["unit price"],
			unitTax: ["unit price tax"],
			shipping: ["shipping charge"],
			discount: ["total discounts"],
			total: ["total amount", "total owed"],
			isCancelled: ["order status"],
			website: ["website"],
		},
	},
	{
		id: "digitalRows",
		required: ["orderId", "orderedAt", "productName", "currency", "amount"],
		columns: {
			orderId: ["order id"],
			itemId: ["digital order item id"],
			orderedAt: ["order date"],
			productName: ["product name"],
			asin: ["asin"],
			quantity: ["quantity ordered", "original quantity"],
			currency: ["price currency code", "base currency code"],
			amount: ["transaction amount"],
			isCancelled: ["order status"],
		},
	},
	{
		id: "refunds",
		required: ["orderId", "refundedAt", "currency", "amount"],
		columns: {
			orderId: ["order id"],
			refundedAt: ["refund date"],
			currency: ["currency"],
			amount: ["refund amount"],
			quantity: ["quantity"],
			reason: ["reversal reason"],
			isCompleted: ["payment status"],
			website: ["website"],
		},
	},
];

/**
 * Finds the position of every known column.
 * @param {Record<string, string[]>} columns - Possible names per field.
 * @param {string[]} header - Column names of the file.
 * @returns {Record<string, number>} Position per field, -1 if the column is missing.
 */
function getPositions(columns, header) {
	const names = header.map((name) => name.trim().toLowerCase().replace(/\s+/g, " "));
	const fields = Object.entries(columns).map(([field, aliases]) => {
		const alias = aliases.find((name) => names.includes(name));
		return [field, names.indexOf(alias)];
	});
	return Object.fromEntries(fields);
}

/**
 * Recognizes a file by its columns. File and folder names are not relevant.
 * @param {string[]} header - Column names of the file.
 * @returns {{type: string, positions: Record<string, number>}|null} Null for unrelated files.
 */
export function getFileLayout(header) {
	for (const { id, required, columns } of FILE_TYPES) {
		const positions = getPositions(columns, header);
		if (required.every((field) => positions[field] !== -1)) {
			return { type: id, positions };
		}
	}
	return null;
}
