'use client';

import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { useInviteLinkQuery } from '@/query/company';
import { useCopyText } from '@/shared/hooks/useCopyText';
import { Button } from '@/shared/ui/Button';
import fieldStyles from '@/shared/ui/FormField/FormField.module.css';
import { Modal } from '@/shared/ui/Modal';
import { QueryState } from '@/shared/ui/QueryState';

import styles from './InviteModal.module.css';

type InviteModalProps = { open: boolean; onClose: () => void };

export function InviteModal({ open, onClose }: InviteModalProps) {
  const { t } = useTranslation('company');
  const link = useInviteLinkQuery(open);
  const copy = useCopyText();
  const url = link.data ? `${window.location.origin}${ROUTES.invite(link.data.code)}` : '';

  return (
    <Modal open={open} onClose={onClose} title={t('inviteModal.title')} closeLabel={t('inviteModal.close')}>
      <div className={styles.body}>
        <p>{t('inviteModal.description')}</p>
        <section className={styles.section} aria-label={t('inviteModal.linkLabel')}>
          <p className={styles.label}>{t('inviteModal.linkLabel')}</p>
          <QueryState query={link} ns="company">
            {() => (
              <div className={styles.row}>
                <input className={fieldStyles.control} value={url} readOnly aria-label={t('inviteModal.linkLabel')} />
                <Button variant="secondary" onClick={() => void copy(url, t('inviteModal.copied'))}>
                  {t('inviteModal.copy')}
                </Button>
              </div>
            )}
          </QueryState>
          <p className={styles.hint}>{t('inviteModal.linkHint')}</p>
        </section>
      </div>
    </Modal>
  );
}
