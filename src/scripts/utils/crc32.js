const POLYNOMIAL = 0xedb88320;
const BYTE_VALUES = 256;
const BITS_PER_BYTE = 8;

const TABLE = Uint32Array.from({ length: BYTE_VALUES }, (_, index) => {
	let value = index;
	for (let bit = 0; bit < BITS_PER_BYTE; bit += 1) {
		value = value & 1 ? (value >>> 1) ^ POLYNOMIAL : value >>> 1;
	}
	return value;
});

/**
 * Continues a CRC-32 checksum as used in ZIP files.
 * @param {Uint8Array} bytes - Next bytes.
 * @param {number} [checksum] - Checksum of the bytes before.
 * @returns {number} Unsigned checksum.
 */
export function getCrc32(bytes, checksum = 0) {
	let value = ~checksum;
	for (const byte of bytes) {
		value = TABLE[(value ^ byte) & (BYTE_VALUES - 1)] ^ (value >>> BITS_PER_BYTE);
	}
	return ~value >>> 0;
}
