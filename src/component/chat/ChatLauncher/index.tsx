'use client';

import { useTranslations } from 'next-intl';

import { useChatStore } from '@/store/chatStore';
import { useChatsQuery } from '@/query/chat';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';

import { CHAT_DOCK_ID } from '../ChatDock';
import styles from './ChatLauncher.module.css';

export function ChatLauncher() {
  const t = useTranslations('chat');
  const { open, toggle } = useChatStore();
  const { data } = useChatsQuery();
  const unread = data?.unreadCount ?? 0;
  const label = open ? t('launcher.close') : t('menuLabel', { count: unread });

  return (
    <Button
      variant="unstyled"
      type="button"
      className={styles.launcher}
      data-open={open || undefined}
      aria-label={label}
      title={label}
      aria-expanded={open}
      aria-controls={CHAT_DOCK_ID}
      onClick={toggle}
    >
      {open ? <Icon name="close" /> : <Icon name="chat" />}
      {unread > 0 && !open && (
        <span className={styles.badge} aria-hidden="true">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </Button>
  );
}
