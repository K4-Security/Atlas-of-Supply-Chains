import { labelsOf } from '@/i18n/config';

const CODE_OF = new Map(Object.entries(labelsOf('onboarding', 'sampleItem')).map(([code, label]) => [label.toLocaleLowerCase(), code] as const));

/** Produces the canonical key used to match equivalent onboarding items. */
export const itemKey = (item: { name: string; sampleCode?: string | null }) => {
  const name = item.name.trim().toLocaleLowerCase();
  return (item.sampleCode ?? CODE_OF.get(name) ?? name).toLocaleLowerCase();
};
