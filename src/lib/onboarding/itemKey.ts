import { en } from '@/i18n/messages';

// Typed item names are matched against the English labels, whatever the UI locale.
const CODE_OF = new Map(
  Object.entries(en.onboarding.sampleItem as Record<string, string>).map(
    ([code, label]) => [label.toLocaleLowerCase(), code] as const,
  ),
);

/** Produces the canonical key used to match equivalent onboarding items. */
export const itemKey = (item: { name: string; sampleCode?: string | null }) => {
  const name = item.name.trim().toLocaleLowerCase();
  return (item.sampleCode ?? CODE_OF.get(name) ?? name).toLocaleLowerCase();
};
