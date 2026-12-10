'use client';

import { useTranslation } from 'react-i18next';

import { useChatStore } from '@/store/chatStore';
import { useChatsQuery } from '@/query/chat';
import { ChatIcon, CloseIcon } from '@/shared/ui/icons';

import { CHAT_DOCK_ID } from '../ChatDock';
import styles from './ChatLauncher.module.css';

export function ChatLauncher() {
  const { t } = useTranslation('chat');
  const { open, toggle } = useChatStore();
  const { data } = useChatsQuery();
  const unread = data?.unreadCount ?? 0;
  const label = open ? t('launcher.close') : t('menuLabel', { count: unread });

  return (
    <button
      type="button"
      className={styles.launcher}
      data-open={open || undefined}
      aria-label={label}
      title={label}
      aria-expanded={open}
      aria-controls={CHAT_DOCK_ID}
      onClick={toggle}
    >
      {open ? (
        <CloseIcon aria-hidden="true" width={24} height={24} />
      ) : (
        <ChatIcon aria-hidden="true" width={26} height={26} />
      )}
      {unread > 0 && !open && (
        <span className={styles.badge} aria-hidden="true">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </button>
  );
}
