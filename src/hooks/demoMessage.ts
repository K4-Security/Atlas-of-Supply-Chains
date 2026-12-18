'use client';

import { useTranslations } from 'next-intl';

import { DEMO_MESSAGES } from '@/constants/demo';

type DemoMessageKey = typeof DEMO_MESSAGES extends ReadonlyMap<string, infer Key> ? Key : never;

/** Shows a sentence stored in the demo data in the screen's language. Anything a user wrote is returned as it is. */
export function useDemoMessage() {
  const t = useTranslations('common');
  return <T extends string | null | undefined>(text: T) => {
    const key = text ? (DEMO_MESSAGES as ReadonlyMap<string, DemoMessageKey>).get(text) : undefined;
    return key ? t(`demoMessage.${key}`) : text;
  };
}
