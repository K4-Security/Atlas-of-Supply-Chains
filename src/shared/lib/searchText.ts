/** Maps text for a case-insensitive search like the Go API, including dotted I and the Greek final sigma. */
export const searchFold = (value: string) => value.replaceAll('İ', 'I').toLowerCase().replaceAll('ς', 'σ');

/** Returns a search term without surrounding white space, folded for comparison with `searchFold` text. */
export const searchTerm = (value: string) => searchFold(value.trim());
