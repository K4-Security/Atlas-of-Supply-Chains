'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';

const SECTIONS = ['items', 'required', 'mismatch', 'returned'] as const;

/** Opens the data request guide over the current screen, so a half-filled form stays as it is. */
export function DataGuideLink() {
  const t = useTranslations('onboarding');
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Button variant="link" size="small" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {t('dataGuide.link')}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t('dataGuide.title')}>
        <div className="u-stack u-text">
          {SECTIONS.map((section) => (
            <section key={section} className="u-stack-xs">
              <h3 className="u-heading">{t(`dataGuide.${section}.title`)}</h3>
              <p>{t(`dataGuide.${section}.body`)}</p>
            </section>
          ))}
        </div>
      </Modal>
    </div>
  );
}
