'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLogoutMutation, useMeQuery } from '@/query/auth';
import { useDisclosure } from '@/shared/hooks/useDisclosure';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { ChevronDownIcon, ProfileIcon } from '@/shared/ui/icons';

import styles from './AccountMenu.module.css';

export function AccountMenu() {
  const { t } = useTranslation(['auth', 'common']);
  const { data: me } = useMeQuery();
  const logout = useLogoutMutation();
  const menu = useDisclosure();
  const [confirming, setConfirming] = useState(false);
  const closeConfirm = () => {
    setConfirming(false);
    logout.reset();
  };

  if (!me) return null;

  return (
    <div className={styles.wrap} {...menu.wrapProps}>
      <button
        className={styles.trigger}
        aria-label={t('account.menuLabel', { email: me.user.email })}
        {...menu.buttonProps}
      >
        <ProfileIcon aria-hidden="true" width={20} height={20} />
        <span className={styles.email} aria-hidden="true">
          {me.user.email}
        </span>
        <ChevronDownIcon aria-hidden="true" width={16} height={16} className={styles.chevron} />
      </button>
      <div className={styles.panel} {...menu.panelProps}>
        <p className={styles.signedInAs}>{t('account.signedInAs')}</p>
        <p className={styles.panelEmail}>{me.user.email}</p>
        {me.company && <p className={styles.company}>{me.company.name}</p>}
        <button
          type="button"
          className={styles.logout}
          onClick={() => {
            menu.close();
            setConfirming(true);
          }}
        >
          {t('account.logout')}
        </button>
      </div>
      <ConfirmModal
        open={confirming}
        onClose={closeConfirm}
        onConfirm={() => logout.mutate()}
        tone="primary"
        title={t('account.logoutConfirmTitle')}
        confirmLabel={t('account.logout')}
        cancelLabel={t('action.cancel', { ns: 'common' })}
        busy={logout.isPending}
        busyLabel={t('state.submitting', { ns: 'common' })}
      >
        <p>{t('account.logoutConfirmBody')}</p>
        <ErrorAlert error={logout.error} ns="auth" />
      </ConfirmModal>
    </div>
  );
}
