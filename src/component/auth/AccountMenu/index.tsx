'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useLogoutMutation, useMeQuery } from '@/query/auth';
import { Disclosure, DisclosurePanel, DisclosureTrigger } from '@/shared/ui/Disclosure';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';

import styles from './AccountMenu.module.css';

export function AccountMenu() {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const { data: me } = useMeQuery();
  const logout = useLogoutMutation();
  const [confirming, setConfirming] = useState(false);
  const closeConfirm = () => {
    setConfirming(false);
    logout.reset();
  };

  if (!me) return null;

  return (
    <Disclosure className={styles.wrap}>
      <DisclosureTrigger className={styles.trigger} aria-label={t('account.menuLabel', { email: me.user.email })}>
        <Icon name="profile" size="md" />
        <span className={styles.email} aria-hidden="true">
          {me.user.email}
        </span>
        <Icon name="chevronDown" size="sm" className={styles.chevron} />
      </DisclosureTrigger>
      <DisclosurePanel className={styles.panel}>
        {({ close }) => (
          <>
            <p className={styles.signedInAs}>{t('account.signedInAs')}</p>
            <p className={styles.panelEmail}>{me.user.email}</p>
            {me.company && <p className={styles.company}>{me.company.name}</p>}
            <Button
              variant="unstyled"
              type="button"
              className={styles.logout}
              onClick={() => {
                close();
                setConfirming(true);
              }}
            >
              {t('account.logout')}
            </Button>
          </>
        )}
      </DisclosurePanel>
      <ConfirmModal
        open={confirming}
        onClose={closeConfirm}
        onConfirm={() => logout.mutate()}
        tone="primary"
        title={t('account.logoutConfirmTitle')}
        confirmLabel={t('account.logout')}
        cancelLabel={tCommon('action.cancel')}
        busy={logout.isPending}
        busyLabel={tCommon('state.submitting')}
      >
        <p>{t('account.logoutConfirmBody')}</p>
        <ErrorAlert error={logout.error} ns="auth" />
      </ConfirmModal>
    </Disclosure>
  );
}
