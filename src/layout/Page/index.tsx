'use client';

import { useTranslations } from 'next-intl';
import { runtimeKey } from '@/i18n/runtimeKey';

import { NAV_ITEMS } from '@/layout/navigation';

import { PageView, type PageProps } from './PageView';
import { usePathname } from '@/i18n/navigation';

const useNavTrail = (): string[] => {
  const t = useTranslations('nav');
  const path = usePathname();
  const under = (href: string) => path === href || path.startsWith(`${href}/`);
  for (const item of NAV_ITEMS) {
    if (item.href && under(item.href)) return [t(runtimeKey(item.labelKey))];
    const child = item.children?.find((c) => under(c.href));
    if (child) return [t(runtimeKey(item.labelKey)), t(runtimeKey(child.labelKey))];
  }
  return [];
};

export function Page(props: PageProps) {
  const t = useTranslations('common');
  const trail = useNavTrail();

  return <PageView {...props} breadcrumb={{ label: t('breadcrumb'), trail }} />;
}
