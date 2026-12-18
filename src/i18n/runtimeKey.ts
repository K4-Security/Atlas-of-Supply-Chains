// next-intl type-checks literal keys; keys built at runtime (API codes, stored labels) opt out here.
export const runtimeKey = (key: string) => key as never;

/** Returns the first key that has a message, falling back to the last one, like i18next key arrays. */
export const firstKey = (t: { has: (key: never) => boolean }, keys: string[]) =>
  runtimeKey(keys.find((k) => t.has(runtimeKey(k))) ?? keys[keys.length - 1]);

/** Translates a runtime-built key with values; neither can be type-checked against the messages. */
export const translateRuntime = (
  t: (key: never, values?: never) => string,
  key: string,
  values: Record<string, string | number>,
) => t(runtimeKey(key), values as never);
