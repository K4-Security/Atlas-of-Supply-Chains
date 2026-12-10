'use client';

import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';

import { NAV_ITEMS } from '@/layout/navigation';

import { PageView, type PageProps } from './PageView';

const useNavTrail = (): string[] => {
  const { t } = useTranslation('nav');
  const path = `/${usePathname().split('/').slice(2).join('/')}`;
  const under = (href: string) => path === href || path.startsWith(`${href}/`);
  for (const item of NAV_ITEMS) {
    if (item.href && under(item.href)) return [t(item.labelKey)];
    const child = item.children?.find((c) => under(c.href));
    if (child) return [t(item.labelKey), t(child.labelKey)];
  }
  return [];
};

export function Page(props: PageProps) {
  const { t } = useTranslation('common');
  const trail = useNavTrail();

  return <PageView {...props} breadcrumb={{ label: t('breadcrumb'), trail }} />;
}
