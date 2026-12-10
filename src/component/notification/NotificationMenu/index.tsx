'use client';

import { useTranslation } from 'react-i18next';

import { useNotificationsQuery } from '@/query/notification';
import { useDisclosure } from '@/shared/hooks/useDisclosure';
import { BellIcon } from '@/shared/ui/icons';

import { NotificationList } from '../NotificationList';
import styles from './NotificationMenu.module.css';

export function NotificationMenu() {
  const { t } = useTranslation('notification');
  const menu = useDisclosure();
  const { data } = useNotificationsQuery();
  const unread = data?.unreadCount ?? 0;

  return (
    <div className={styles.wrap} {...menu.wrapProps}>
      <button className={styles.trigger} aria-label={t('menuLabel', { count: unread })} {...menu.buttonProps}>
        <BellIcon aria-hidden="true" width={20} height={20} />
        {unread > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      <div className={styles.panel} {...menu.panelProps}>
        {menu.open && <NotificationList onNavigate={menu.close} />}
      </div>
    </div>
  );
}
