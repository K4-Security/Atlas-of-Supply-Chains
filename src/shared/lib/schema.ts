import { z } from 'zod';

export const requiredText = (max: number) => z.string().trim().min(1).max(max);
export const optionalText = (max: number) => z.string().trim().max(max).optional();

// Zod counts an emoji as one character; text areas and the API count it as two, so these compare the string length.
export const requiredLongText = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .refine((v) => v.length <= max);
export const optionalLongText = (max: number) =>
  z
    .string()
    .trim()
    .refine((v) => v.length <= max)
    .optional();
