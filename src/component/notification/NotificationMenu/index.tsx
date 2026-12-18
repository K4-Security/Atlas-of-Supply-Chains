'use client';

import { useTranslations } from 'next-intl';

import { useNotificationsQuery } from '@/query/notification';
import { Disclosure, DisclosurePanel, DisclosureTrigger } from '@/shared/ui/Disclosure';
import { Icon } from '@/shared/ui/Icon';

import { NotificationList } from '../NotificationList';
import styles from './NotificationMenu.module.css';

export function NotificationMenu() {
  const t = useTranslations('notification');
  const { data, isError } = useNotificationsQuery();
  const unread = data?.unreadCount ?? 0;
  // Without any data a count of 0 would read as "nothing new", so the bell says it could not load instead.
  const failed = !data && isError;

  return (
    <Disclosure className={styles.wrap}>
      <DisclosureTrigger
        className={styles.trigger}
        aria-label={failed ? t('menuLabelFailed') : t('menuLabel', { count: unread })}
      >
        <Icon name="bell" size="md" />
        {failed && (
          <span className={styles.badge} aria-hidden="true">
            !
          </span>
        )}
        {!failed && unread > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </DisclosureTrigger>
      <DisclosurePanel className={styles.panel}>
        {({ open, close }) => open && <NotificationList onNavigate={close} />}
      </DisclosurePanel>
    </Disclosure>
  );
}
