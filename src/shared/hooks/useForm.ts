import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z, type ZodType } from 'zod';

type StringKeys<T> = { [K in keyof T]: T[K] extends string ? K : never }[keyof T];

type UseFormOptions = {
  onEdit?: () => void;
};

/** Validates values with the supplied schema and returns parsed data when valid.
 * Field bindings reveal localized errors only after a field is touched. */
export function useForm<T extends Record<string, unknown>>(
  schema: ZodType<T>,
  initial: T | (() => T),
  { onEdit }: UseFormOptions = {},
) {
  const { t } = useTranslation('common');
  const [values, setValues] = useState<T>(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const result = schema.safeParse(values);
  const fieldErrors: Partial<Record<string, string[]>> = result.success ? {} : z.flattenError(result.error).fieldErrors;

  const touch = (...keys: (keyof T)[]) =>
    setTouched((prev) => (keys.every((k) => prev[k]) ? prev : { ...prev, ...Object.fromEntries(keys.map((k) => [k, true])) }));

  const set = (next: Partial<T>) => {
    setValues((v) => ({ ...v, ...next }));
    touch(...(Object.keys(next) as (keyof T)[]));
    onEdit?.();
  };

  const error = (key: keyof T): string | undefined => {
    const messageKey = touched[key] ? fieldErrors[key as string]?.[0] : undefined;
    return messageKey ? t(messageKey) : undefined;
  };

  const field = <K extends StringKeys<T>>(key: K) => ({
    name: String(key),
    value: values[key] as string,
    onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value } as unknown as Partial<T>),
    onBlur: () => touch(key),
    error: error(key),
    requiredLabel: t('validation.requiredMark'),
  });

  return {
    values,
    set,
    field,
    error,
    touch,
    isValid: result.success,
    data: result.success ? result.data : null,
  };
}
