/** A vLEI credential file (GLEIF ACDC) must be a JSON object; null for any other text. */
export const parseCredential = (credential: string): Record<string, unknown> | null => {
  try {
    const parsed: unknown = JSON.parse(credential);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

export const isCredentialObject = (credential: string) => parseCredential(credential) !== null;
