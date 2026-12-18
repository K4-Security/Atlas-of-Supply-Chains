'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { storeAdminLocale } from '@/i18n/client/locale';
import { useRouter } from '@/i18n/navigation';
import { TopNav } from '@/layout/TopNav';
import { useAdminLogoutMutation, useAdminSessionQuery } from '@/query/admin';
import { ROUTES } from '@/shared/config';
import { Disclosure, DisclosurePanel, DisclosureTrigger } from '@/shared/ui/Disclosure';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';

// Same account menu look as the company pages, so both headers line up.
import styles from '@/component/auth/AccountMenu/AccountMenu.module.css';

/** The company pages' top bar with the admin account menu and the admin language store. */
export function AdminHeader() {
  return <TopNav account={<AdminAccountMenu />} storeLocale={storeAdminLocale} />;
}

function AdminAccountMenu() {
  const t = useTranslations('admin');
  const router = useRouter();
  const { data: session } = useAdminSessionQuery();
  const logout = useAdminLogoutMutation();
  const [confirming, setConfirming] = useState(false);
  const loginId = session?.admin.loginId;

  if (!loginId) return null;

  return (
    <Disclosure className={styles.wrap}>
      <DisclosureTrigger className={styles.trigger} aria-label={`${t('header.accountLabel')}: ${loginId}`}>
        <Icon name="profile" size="md" />
        <span className={styles.email} aria-hidden="true">
          {loginId}
        </span>
        <Icon name="chevronDown" size="sm" className={styles.chevron} />
      </DisclosureTrigger>
      <DisclosurePanel className={styles.panel}>
        {({ close }) => (
          <>
            <p className={styles.signedInAs}>{t('header.accountLabel')}</p>
            <p className={styles.panelEmail}>{loginId}</p>
            <Button
              variant="unstyled"
              type="button"
              className={styles.logout}
              onClick={() => {
                close();
                setConfirming(true);
              }}
            >
              {t('header.logout')}
            </Button>
          </>
        )}
      </DisclosurePanel>
      <ConfirmModal
        open={confirming}
        onClose={() => {
          setConfirming(false);
          logout.reset();
        }}
        onConfirm={() => logout.mutate(undefined, { onSuccess: () => router.replace(ROUTES.login) })}
        tone="primary"
        title={t('header.logoutTitle')}
        confirmLabel={t('header.logout')}
        cancelLabel={t('header.cancel')}
        busy={logout.isPending}
      >
        <p>{t('header.logoutDescription')}</p>
        {logout.error && <ErrorAlert error={logout.error} ns="admin" />}
      </ConfirmModal>
    </Disclosure>
  );
}
