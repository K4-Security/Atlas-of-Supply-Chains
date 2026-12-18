'use client';

import { ScrollFade } from '@/shared/ui/ScrollFade';
import { useEffect, useId, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { runtimeKey, translateRuntime } from '@/i18n/runtimeKey';

import { linkTargetPath } from '@/shared/config/linkTarget';
import { useNotificationsQuery, useReadNotifications } from '@/query/notification';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { RelativeDateTime } from '@/shared/ui/RelativeDateTime';
import { errorCause, isGone } from '@/shared/lib/errorCause';
import { Button } from '@/shared/ui/Button';
import { QueryState } from '@/shared/ui/QueryState';
import { StateView } from '@/shared/ui/StateView';
import { useToastStore } from '@/shared/ui/Toast';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { notificationCategory, notificationType } from '@/constants/notification';
import { NOTIFICATION_PAGE_SIZE, type Notification } from '@/schema/notification';
import styles from './NotificationList.module.css';
import { Link } from '@/i18n/navigation';

const TYPE_ICONS = {
  connection: 'link',
  identity: 'shieldCheck',
  data: 'database',
  extension: 'calendar',
  notice: 'info',
} as const satisfies Record<string, IconName>;

type NotificationListProps = {
  onNavigate?: () => void;
};

/** Opening the notification popup leaves unread state intact until the user acts on a row or marks items read. */
export function NotificationList({ onNavigate }: NotificationListProps) {
  const t = useTranslations('notification');
  const tOnboarding = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const headingId = useId();
  const markAllId = useId();
  const lastReadControl = useRef<{ id: string | null; control: 'item' | 'check' | 'all' } | null>(null);
  const restoreFocus = useRef(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  /** Index of the first row `Show more` will add; once it arrives the list scrolls to it and focuses it. */
  const revealFrom = useRef<number | null>(null);
  const query = useNotificationsQuery();
  const showToast = useToastStore((s) => s.show);
  const onFailed = (error: unknown, id: string | null) => {
    if (lastReadControl.current?.id === id) restoreFocus.current = true;
    showToast(`${t('readError')} ${tCommon(`submitError.${errorCause(error)}`)}`, 'danger', 5000);
  };
  const markRead = useReadNotifications(onFailed);
  const formatDate = useFormatDate();

  const unread = query.data?.unreadCount ?? 0;
  const focusList = () => scrollerRef.current?.focus({ preventScroll: true });
  const read = (n: Notification, control?: 'item' | 'check') => {
    if (n.read) return;
    if (control) {
      lastReadControl.current = { id: n.id, control };
      focusList();
    }
    markRead(n.id);
  };

  useEffect(() => {
    const last = lastReadControl.current;
    const list = scrollerRef.current;
    if (!restoreFocus.current || !last || !list) return;
    if (document.activeElement !== list) {
      restoreFocus.current = false;
      return;
    }
    const trigger =
      last.control === 'all'
        ? document.getElementById(markAllId)
        : list.querySelector<HTMLElement>(
            '[data-notification-id="' + CSS.escape(last.id ?? '') + '"] [data-read-control="' + last.control + '"]',
          );
    if (!trigger || trigger.matches(':disabled')) return;
    restoreFocus.current = false;
    trigger.focus({ preventScroll: true });
  }, [markAllId, query.data]);

  // After `Show more`, bring the first new row to the top of the list and move focus to it, so neither the eye nor
  // the keyboard has to hunt for where the new page starts. Rows without a control keep focus on the list.
  useEffect(() => {
    const from = revealFrom.current;
    const list = scrollerRef.current;
    const count = query.data?.items.length ?? 0;
    if (from === null || !list || count <= from) return;
    revealFrom.current = null;
    const row = list.querySelectorAll<HTMLElement>('[data-notification-id]')[from];
    if (!row) return;
    const top = list.scrollTop + row.getBoundingClientRect().top - list.getBoundingClientRect().top;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    if (document.activeElement === list) row.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true });
  }, [query.data]);

  const header = (
    <div className={styles.header}>
      <h2 id={headingId} className={styles.title}>
        {t('title')}
        {unread > 0 && (
          <span className={styles.count}>
            <span aria-hidden="true">{unread > 99 ? '99+' : unread}</span>
            <span className="visually-hidden">{t('unreadCount', { count: unread })}</span>
          </span>
        )}
      </h2>
      {/* Move focus into the list before marking all read so focus survives the button's removal. */}
      {unread > 0 && (
        <Button
          id={markAllId}
          size="small"
          variant="ghost"
          className={styles.markAll}
          onClick={() => {
            lastReadControl.current = { id: null, control: 'all' };
            focusList();
            markRead(null);
          }}
        >
          {t('markAllRead')}
        </Button>
      )}
    </div>
  );

  if (!query.data || isGone(query.error))
    return (
      <>
        {header}
        <div className={styles.scroller}>
          <QueryState query={query} ns="notification">
            {() => null}
          </QueryState>
        </div>
      </>
    );

  const { items, total } = query.data;

  const body = (n: Notification) => {
    const category = notificationCategory(n.kind, n.result);
    const type = notificationType(category);
    const item = n.itemCode ? tOnboarding(runtimeKey(`sampleItem.${n.itemCode}`)) : (n.itemName ?? '');
    const until = n.kind === 'EXTENSION_REQUESTED' ? n.result : null;
    const message = t.has(
      runtimeKey(`message.${n.kind}.${item ? `${n.result}_ITEM` : until ? 'DEFAULT' : (n.result ?? 'DEFAULT')}`),
    )
      ? translateRuntime(
          t,
          `message.${n.kind}.${item ? `${n.result}_ITEM` : until ? 'DEFAULT' : (n.result ?? 'DEFAULT')}`,
          { company: n.subjectName ?? '', date: until ? formatDate(until) : '', item },
        )
      : t('message.fallback');
    return (
      <>
        <span className={styles.icon} aria-hidden="true">
          <Icon name={TYPE_ICONS[type]} size="sm" />
        </span>
        <span className={styles.content}>
          <span className={styles.head}>
            <span className={styles.category}>
              {!n.read && <span className={styles.dot} aria-hidden="true" />}
              <span className="visually-hidden">{n.read ? t('read') : t('unread')}, </span>
              <span className="visually-hidden">{t(`type.${type}`)}: </span>
              {n.actionRequired && (
                <span className={styles.todo} title={t('todo')}>
                  <Icon name="attention" size="xs" />
                  <span className="visually-hidden">{t('todo')}, </span>
                </span>
              )}
              <span className="u-preview-title">{t(`category.${category}`)}</span>
            </span>
            <RelativeDateTime className={styles.time} value={n.createdAt} />
          </span>
          <span className={`${styles.message} u-preview-body`} title={message}>
            {message}
          </span>
        </span>
      </>
    );
  };

  return (
    <>
      {header}
      <ScrollFade className={styles.scrollArea}>
        <div ref={scrollerRef} className={styles.scroller} tabIndex={-1} role="region" aria-labelledby={headingId}>
          {items.length === 0 ? (
            <StateView title={t('emptyBy.all')} description={t('emptyHint')} />
          ) : (
            <ul className={styles.list} aria-labelledby={headingId}>
              {items.map((n) => (
                <li key={n.id} className={styles.row} data-notification-id={n.id} data-unread={!n.read || undefined}>
                  {n.target ? (
                    <Link
                      className={styles.item}
                      href={linkTargetPath(n.target)}
                      onClick={() => read(n)}
                      onNavigate={onNavigate}
                    >
                      {body(n)}
                    </Link>
                  ) : n.read ? (
                    <div className={styles.item}>{body(n)}</div>
                  ) : (
                    <Button
                      variant="unstyled"
                      type="button"
                      className={styles.item}
                      data-read-control="item"
                      onClick={() => read(n, 'item')}
                    >
                      {body(n)}
                    </Button>
                  )}
                  {!n.read && (
                    <Button
                      variant="unstyled"
                      type="button"
                      className={styles.readButton}
                      aria-label={t('markRead', {
                        title: [t(`category.${notificationCategory(n.kind, n.result)}`), n.subjectName]
                          .filter(Boolean)
                          .join(' · '),
                      })}
                      title={t('markReadShort')}
                      data-read-control="check"
                      onClick={() => read(n, 'check')}
                    >
                      <Icon name="check" size="sm" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </ScrollFade>
      {query.hasNextPage && (
        <div className={styles.footer}>
          {query.isFetchNextPageError && (
            <p className="u-small u-danger" role="alert">
              {t('moreError')}
            </p>
          )}
          <Button
            size="small"
            variant="ghost"
            fullWidth
            disabled={query.isFetchingNextPage || query.reading}
            onClick={() => {
              // Keep focus inside the popup when this button is disabled or removed on the final page.
              scrollerRef.current?.focus({ preventScroll: true });
              revealFrom.current = items.length;
              void query.fetchNextPage();
            }}
          >
            {query.isFetchingNextPage
              ? tCommon('state.loading')
              : query.isFetchNextPageError
                ? tCommon('action.retry')
                : t('more', { count: Math.min(NOTIFICATION_PAGE_SIZE, total - items.length) })}
          </Button>
        </div>
      )}
    </>
  );
}
