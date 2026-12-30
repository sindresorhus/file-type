export const maximumUntrustedSkipSizeInBytes = 16 * 1024 * 1024;

export class ParserHardLimitError extends Error {}

export function getSafeBound(value, maximum, reason) {
	if (
		!Number.isFinite(value)
		|| value < 0
		|| value > maximum
	) {
		throw new ParserHardLimitError(`${reason} has invalid size ${value} (maximum ${maximum} bytes)`);
	}

	return value;
}

export async function safeIgnore(tokenizer, length, {maximumLength = maximumUntrustedSkipSizeInBytes, reason = 'skip'} = {}) {
	const safeLength = getSafeBound(length, maximumLength, reason);
	await tokenizer.ignore(safeLength);
}

export async function safeReadBuffer(tokenizer, buffer, options, {maximumLength = buffer.length, reason = 'read'} = {}) {
	const length = options?.length ?? buffer.length;
	const safeLength = getSafeBound(length, maximumLength, reason);
	return tokenizer.readBuffer(buffer, {
		...options,
		length: safeLength,
	});
}

export function checkBytes(buffer, headers, {offset = 0, mask} = {}) {
	// `headers` may be an ASCII string, compared by character code so a mismatch costs no conversion.
	for (let index = 0; index < headers.length; index++) {
		const header = typeof headers === 'string' ? headers.charCodeAt(index) : headers[index]; // eslint-disable-line unicorn/prefer-code-point
		const byte = buffer[offset + index];
		if (header !== (mask ? mask[index] & byte : byte)) {
			return false;
		}
	}

	return true;
}

export function hasUnknownFileSize(tokenizer) {
	const fileSize = tokenizer.fileInfo.size;
	return (
		!Number.isFinite(fileSize)
		|| fileSize === Number.MAX_SAFE_INTEGER
	);
}

export function hasExceededUnknownSizeScanBudget(tokenizer, startOffset, maximumBytes) {
	return (
		hasUnknownFileSize(tokenizer)
		&& tokenizer.position - startOffset > maximumBytes
	);
}
