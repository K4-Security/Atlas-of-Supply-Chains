'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { isLocale, LANGUAGES, locales, type Locale } from '@/i18n/config';
import { storeLocale } from '@/i18n/client/locale';
import { Button } from '@/shared/ui/Button';
import { Disclosure, DisclosurePanel, DisclosureTrigger } from '@/shared/ui/Disclosure';
import { Flag } from '@/shared/ui/Flag';
import { Icon } from '@/shared/ui/Icon';

import styles from './LanguageSwitcher.module.css';

// Locale changes re-render the current route. The admin layout stores its locale separately.
export function LanguageSwitcher({ store = storeLocale }: { store?: (locale: Locale) => void } = {}) {
  const t = useTranslations('common');
  const locale = useLocale();
  const current = LANGUAGES[isLocale(locale) ? locale : locales[0]];
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const choose = (next: Locale) => {
    if (next === locale) return;
    store(next);
    startTransition(() => router.refresh());
  };

  return (
    <Disclosure className={styles.wrap}>
      <DisclosureTrigger
        className={styles.trigger}
        aria-label={t('language.menuLabel', { name: current.name })}
        aria-busy={pending}
        disabled={pending}
      >
        <Flag code={current.flag} />
        <span aria-hidden="true">{current.code}</span>
        <Icon name="chevronDown" size="sm" />
      </DisclosureTrigger>
      <DisclosurePanel as="ul" className={styles.panel} aria-label={t('language.label')}>
        {({ close }) =>
          locales.map((l) => (
            <li key={l}>
              {/* Screen readers hear each language named in itself, whatever the current language. */}
              <Button
                variant="unstyled"
                type="button"
                className={styles.option}
                lang={l}
                aria-label={LANGUAGES[l].name}
                aria-current={l === locale ? 'true' : undefined}
                onClick={() => {
                  close();
                  choose(l);
                }}
              >
                <Flag code={LANGUAGES[l].flag} />
                <span className={styles.optionName} aria-hidden="true">
                  {LANGUAGES[l].code}
                </span>
                {l === locale && <Icon name="check" size="sm" />}
              </Button>
            </li>
          ))
        }
      </DisclosurePanel>
    </Disclosure>
  );
}
