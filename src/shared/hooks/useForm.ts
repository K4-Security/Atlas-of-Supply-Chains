import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { runtimeKey } from '@/i18n/runtimeKey';
import { z, type ZodType } from 'zod';

type StringKeys<T> = { [K in keyof T]: T[K] extends string ? K : never }[keyof T];

type UseFormOptions<T> = {
  onEdit?: () => void;
  /** Fields whose errors stay hidden while typing and appear only after the field loses focus. */
  touchOnBlur?: readonly (keyof T)[];
};

/** Validates values with the supplied schema and returns parsed data when valid.
 * Field bindings reveal localized errors only after a field is touched. */
export function useForm<T extends Record<string, unknown>>(
  schema: ZodType<T>,
  initial: T | (() => T),
  { onEdit, touchOnBlur = [] }: UseFormOptions<T> = {},
) {
  const t = useTranslations('common');
  const tAll = useTranslations();
  const [values, setValues] = useState<T>(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const result = schema.safeParse(values);
  const fieldErrors: Partial<Record<string, string[]>> = result.success ? {} : z.flattenError(result.error).fieldErrors;

  const touch = (...keys: (keyof T)[]) =>
    setTouched((prev) =>
      keys.every((k) => prev[k]) ? prev : { ...prev, ...Object.fromEntries(keys.map((k) => [k, true])) },
    );

  const set = (next: Partial<T>) => {
    setValues((v) => ({ ...v, ...next }));
    touch(...(Object.keys(next) as (keyof T)[]).filter((k) => !touchOnBlur.includes(k)));
    onEdit?.();
  };

  const error = (key: keyof T): string | undefined => {
    const messageKey = touched[key] ? fieldErrors[key as string]?.[0] : undefined;
    if (!messageKey) return undefined;
    // A schema message is a common key, or a full key such as identifier.format.LEI for another namespace.
    return t.has(runtimeKey(messageKey)) ? t(runtimeKey(messageKey)) : tAll(runtimeKey(messageKey));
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
