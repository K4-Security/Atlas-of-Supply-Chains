'use client';

import { ScrollFade } from '@/shared/ui/ScrollFade';
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useTranslations } from 'next-intl';

import { useChatStore } from '@/store/chatStore';
import {
  useChatsQuery,
  useChatThreadQuery,
  useCloseChatMutation,
  useMarkChatReadMutation,
  useReopenChatMutation,
  useSendChatMessageMutation,
} from '@/query/chat';
import { getChatThread } from '@/api/chat';
import { CHAT_MESSAGE_MAX, type ChatMessage, type ChatThread } from '@/schema/chat';
import { useCompanyDetailStore } from '@/store/companyStore';
import { useBreakpoint } from '@/shared/hooks/useBreakpoint';
import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { RelativeDateTime } from '@/shared/ui/RelativeDateTime';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { errorCause } from '@/shared/lib/errorCause';
import { isComposingKey } from '@/shared/lib/ime';
import { Icon } from '@/shared/ui/Icon';
import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';
import { QueryState } from '@/shared/ui/QueryState';
import { Spinner } from '@/shared/ui/Spinner';
import { StateView } from '@/shared/ui/StateView';
import { useToastStore } from '@/shared/ui/Toast';

import styles from './ChatDock.module.css';

export const CHAT_DOCK_ID = 'chat-dock';

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';

const LINES_FOCUSED = 3;
const LINES_MAX = 3;

/** Keeps chat open across navigation so users can continue the current conversation. */
export function ChatDock() {
  const t = useTranslations('chat');
  const tCommon = useTranslations('common');
  const { open, companyId, listStatus, showList, close } = useChatStore();
  const thread = useChatThreadQuery(open ? companyId : null);
  const dockRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const title = companyId
    ? (thread.data?.company.name ?? t('title'))
    : t(listStatus === 'CLOSED' ? 'list.closedTitle' : 'title');
  const bp = useBreakpoint();
  // Below laptop width the dock covers the page under the top bar, so it acts as a modal sheet.
  const sheet = bp === 'mobile' || bp === 'compact';

  // Declared before the heading focus below so it still sees the element that opened the dock.
  useEffect(() => {
    if (!open) return;
    const dock = dockRef.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      const active = document.activeElement;
      if (!dock?.isConnected || (active && active !== document.body && !dock.contains(active))) return;
      const back =
        opener?.isConnected && !dock.contains(opener) && opener.getClientRects().length > 0
          ? opener
          : document.querySelector<HTMLElement>(`[aria-controls="${CHAT_DOCK_ID}"]`);
      back?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (open) headingRef.current?.focus();
  }, [open, companyId]);

  useEffect(() => {
    if (!open || !sheet) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      const dock = dockRef.current;
      if (e.key !== 'Tab' || e.defaultPrevented || !dock || document.querySelector('dialog[open]')) return;
      const focusable = Array.from(dock.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.getClientRects().length > 0,
      );
      if (focusable.length === 0) return;
      const index = focusable.indexOf(document.activeElement as HTMLElement);
      const wrap = index === -1 || (e.shiftKey ? index === 0 : index === focusable.length - 1);
      if (!wrap) return;
      e.preventDefault();
      (e.shiftKey ? focusable.at(-1) : focusable[0])?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, sheet]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) close();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, close]);

  // On phones the on-screen keyboard covers the bottom of the layout viewport (iOS does not resize it), so the
  // sheet ends where the visible area ends and the composer stays above the keyboard.
  useEffect(() => {
    const viewport = window.visualViewport;
    const dock = dockRef.current;
    if (!open || !viewport || !dock) return;
    const fit = () =>
      dock.style.setProperty(
        '--chat-keyboard',
        `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`,
      );
    fit();
    viewport.addEventListener('resize', fit);
    viewport.addEventListener('scroll', fit);
    return () => {
      viewport.removeEventListener('resize', fit);
      viewport.removeEventListener('scroll', fit);
      dock.style.removeProperty('--chat-keyboard');
    };
  }, [open]);

  return (
    <section
      ref={dockRef}
      id={CHAT_DOCK_ID}
      className={styles.dock}
      hidden={!open}
      role={sheet ? 'dialog' : undefined}
      aria-modal={sheet || undefined}
      aria-labelledby={`${CHAT_DOCK_ID}-title`}
    >
      <header className={styles.head}>
        {(companyId || listStatus === 'CLOSED') && (
          <Button
            variant="unstyled"
            type="button"
            className={styles.iconButton}
            aria-label={t(companyId ? 'dock.back' : 'list.backToActive')}
            title={t(companyId ? 'dock.back' : 'list.backToActive')}
            onClick={() => showList(companyId ? undefined : 'ACTIVE')}
          >
            <Icon name="chevronRight" size="md" className={styles.back} />
          </Button>
        )}
        <div className={styles.heading}>
          <div className={styles.titleRow}>
            <h2 id={`${CHAT_DOCK_ID}-title`} ref={headingRef} tabIndex={-1} className={styles.title}>
              {title}
            </h2>
            {companyId && thread.data && <ViewAllButton companyId={companyId} companyName={thread.data.company.name} />}
          </div>
          {companyId && thread.data?.contact && <ThreadContact contact={thread.data.contact} />}
        </div>
        {!companyId && listStatus === 'ACTIVE' && (
          <DockMenu
            items={[
              {
                label: t('list.showClosed'),
                onSelect: () => showList('CLOSED'),
              },
            ]}
          />
        )}
        {companyId && thread.data?.conversationId && thread.data.status === 'ACTIVE' && (
          <CloseConversation conversationId={thread.data.conversationId} companyName={thread.data.company.name} />
        )}
        <Button
          variant="unstyled"
          type="button"
          className={styles.iconButton}
          aria-label={tCommon('action.close')}
          title={tCommon('action.close')}
          onClick={close}
        >
          <Icon name="close" size="md" />
        </Button>
      </header>
      <div className={styles.body}>
        {open && !companyId && <ConversationList status={listStatus} />}
        {open && companyId && (
          <QueryState query={thread} ns="chat">
            {(data) => <Conversation key={companyId} companyId={companyId} thread={data} />}
          </QueryState>
        )}
      </div>
    </section>
  );
}

function ThreadContact({ contact }: { contact: NonNullable<ChatThread['contact']> }) {
  return (
    <div className={styles.contact}>
      {contact.representativeName && <span>{contact.representativeName}</span>}
      {contact.loginEmail && <span>{contact.loginEmail}</span>}
    </div>
  );
}

/** Beside the company name: opens the shared company detail modal over the dock, which keeps the draft and scroll. */
function ViewAllButton({ companyId, companyName }: { companyId: string; companyName: string }) {
  const t = useTranslations('chat');
  const showDetail = useCompanyDetailStore((s) => s.show);
  return (
    <Button
      variant="unstyled"
      type="button"
      className={styles.textButton}
      aria-label={t('header.viewAllLabel', { name: companyName })}
      onClick={() => showDetail(companyId)}
    >
      {t('header.viewAll')}
      <Icon name="chevronRight" size="xs" />
    </Button>
  );
}

type MenuItem = { label: string; onSelect: () => void; danger?: boolean };

function DockMenu({ items }: { items: MenuItem[] }) {
  const t = useTranslations('chat');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.defaultPrevented || e.key !== 'Escape' || !ref.current) return;
      if (!ref.current.contains(e.target as Node) && e.target !== document.body) return;
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      ref.current.querySelector('button')?.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  return (
    <div ref={ref} className={styles.menuWrap}>
      <Button
        variant="unstyled"
        type="button"
        className={styles.iconButton}
        aria-label={t('dock.more')}
        title={t('dock.more')}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        <svg aria-hidden="true" width={20} height={20} viewBox="0 0 24 24" fill="currentColor">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </Button>
      {open && (
        <ul id={menuId} role="menu" className={styles.menu}>
          {items.map((item) => (
            <li key={item.label} role="none">
              <Button
                variant="unstyled"
                type="button"
                role="menuitem"
                className={styles.menuItem}
                data-danger={item.danger || undefined}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
              >
                {item.label}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CloseConversation({ conversationId, companyName }: { conversationId: string; companyName: string }) {
  const t = useTranslations('chat');
  const tCommon = useTranslations('common');
  const closeRoom = useCloseChatMutation();
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <DockMenu
        items={[
          {
            label: t('close.action'),
            onSelect: () => setConfirming(true),
            danger: true,
          },
        ]}
      />
      <ConfirmModal
        open={confirming}
        onClose={() => {
          setConfirming(false);
          closeRoom.reset();
        }}
        onConfirm={() =>
          closeRoom.mutate(conversationId, {
            onSuccess: () => setConfirming(false),
          })
        }
        title={t('close.title')}
        tone="danger"
        confirmLabel={t('close.confirm')}
        cancelLabel={tCommon('action.cancel')}
        busy={closeRoom.isPending}
        busyLabel={t('close.closing')}
      >
        <p>{t('close.body', { name: companyName })}</p>
        <ErrorAlert error={closeRoom.error} ns="chat" />
      </ConfirmModal>
    </>
  );
}

function ConversationList({ status }: { status: 'ACTIVE' | 'CLOSED' }) {
  const t = useTranslations('chat');
  const tCommon = useTranslations('common');
  const showCompany = useChatStore((s) => s.showCompany);
  const activeId = useChatStore((s) => s.lastCompanyId);
  const query = useChatsQuery(status);
  const data = query.data?.items;
  const closed = status === 'CLOSED';

  if (data === undefined)
    return query.error ? (
      <StateView
        title={t('list.error')}
        actions={
          <Button variant="secondary" disabled={query.isFetching} onClick={() => void query.refetch()}>
            {tCommon('action.retry')}
          </Button>
        }
      />
    ) : (
      <Spinner label={tCommon('state.loading')} />
    );
  if (data.length === 0)
    return (
      <StateView
        title={t(closed ? 'list.closedEmpty' : 'list.empty')}
        description={closed ? undefined : t('list.emptyHint')}
      />
    );
  return (
    <ScrollFade>
      <ul className={styles.list} aria-label={t(closed ? 'list.closedTitle' : 'dock.recent')}>
        {data.map((c) => (
          <li key={c.conversationId}>
            <Button
              variant="unstyled"
              type="button"
              className={styles.item}
              data-unread={(!closed && c.unreadCount > 0) || undefined}
              aria-current={c.company.id === activeId || undefined}
              onClick={() => showCompany(c.company.id)}
            >
              <span className={styles.itemHead}>
                <span className={`${styles.name} u-preview-title`} title={c.company.name}>
                  {c.company.name}
                </span>
                <span className={styles.time}>
                  {/* The closed list is read only as a whole; elsewhere a short label, with the reason for screen readers and on hover */}
                  {!c.canSend && !closed && (
                    <span title={t(`list.blocked.${c.blockedReason ?? 'NOT_CONNECTED'}`)}>
                      <span>{t('list.readOnly')} · </span>
                      <span className="visually-hidden">
                        {t(`list.blocked.${c.blockedReason ?? 'NOT_CONNECTED'}`)},{' '}
                      </span>
                    </span>
                  )}
                  <RelativeDateTime value={c.updatedAt} />
                </span>
              </span>
              <span className={styles.itemBody}>
                <span className={`${styles.preview} u-preview-body`}>
                  {c.lastMessage
                    ? `${c.lastMessage.mine ? `${t('window.you')}: ` : ''}${c.lastMessage.body}`
                    : t('list.noMessages')}
                </span>
                {!closed && c.unreadCount > 0 && (
                  <span className={styles.count}>
                    <span aria-hidden="true">{c.unreadCount > 99 ? '99+' : c.unreadCount}</span>
                    <span className="visually-hidden">{t('list.unread', { count: c.unreadCount })}</span>
                  </span>
                )}
              </span>
            </Button>
          </li>
        ))}
        {query.hasNextPage && (
          <li className={styles.moreConversations}>
            {query.isFetchNextPageError && (
              <p className="u-small u-danger" role="alert">
                {t('list.moreError')}
              </p>
            )}
            <Button
              size="small"
              variant="ghost"
              fullWidth
              onClick={() => void query.fetchNextPage()}
              disabled={query.isFetching}
            >
              {query.isFetchingNextPage
                ? t('list.loadingMore')
                : query.isFetchNextPageError
                  ? tCommon('action.retry')
                  : t('list.loadMore')}
            </Button>
          </li>
        )}
      </ul>
    </ScrollFade>
  );
}

function mergeMessages(older: ChatMessage[], newer: ChatMessage[]) {
  const messages = new Map(older.map((message) => [message.id, message]));
  for (const message of newer) messages.set(message.id, message);
  return [...messages.values()].sort((a, b) => a.id.length - b.id.length || a.id.localeCompare(b.id));
}

function Conversation({ companyId, thread }: { companyId: string; thread: ChatThread }) {
  const t = useTranslations('chat');
  const tCommon = useTranslations('common');
  const formatDate = useFormatDate();
  const send = useSendChatMessageMutation(companyId);
  const sentId = send.data?.id;
  const reopen = useReopenChatMutation();
  const showToast = useToastStore((state) => state.show);
  const { mutate: read } = useMarkChatReadMutation((error) =>
    showToast(`${t('window.readError')} ${tCommon(`submitError.${errorCause(error)}`)}`, 'danger', 5000),
  );
  const draftVersion = useRef(0);
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const [earlier, setEarlier] = useState<{
    messages: ChatMessage[];
    next: string | null;
  } | null>(null);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [earlierError, setEarlierError] = useState(false);
  const keepBottomGap = useRef<number | null>(null);
  const followLatest = useRef(true);
  const { conversationId } = thread;
  const [history, setHistory] = useState(() => ({
    latest: thread.messages,
    retained: thread.messages,
    cursor: thread.nextBeforeMessageId,
  }));
  if (history.latest !== thread.messages) {
    // No shared message means more than a page arrived since the last poll: restart from it so earlier messages can be loaded.
    const known = new Set(history.retained.map((message) => message.id));
    const gap = known.size > 0 && !thread.messages.some((message) => known.has(message.id));
    if (gap) setEarlier(null);
    setHistory({
      latest: thread.messages,
      retained: gap ? thread.messages : mergeMessages(history.retained, thread.messages),
      cursor: gap ? thread.nextBeforeMessageId : history.cursor,
    });
  }
  const messages = mergeMessages(earlier?.messages ?? [], history.retained);
  const before = earlier ? earlier.next : history.cursor;
  const currentBefore = useRef(before);
  const lastId = messages.at(-1)?.id;
  const body = draft.trim();
  const closed = thread.status === 'CLOSED';
  const blocked = thread.canSend ? null : t(`blocked.${thread.blockedReason ?? 'NOT_CONNECTED'}`);
  const ready = !blocked && body.length > 0 && body.length <= CHAT_MESSAGE_MAX && !send.isPending;
  const expanded = focused || draft.length > 0;

  useLayoutEffect(() => {
    currentBefore.current = before;
  }, [before]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (list && followLatest.current) list.scrollTop = list.scrollHeight;
  }, [lastId, send.isPending]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (list && keepBottomGap.current !== null) list.scrollTop = list.scrollHeight - keepBottomGap.current;
    keepBottomGap.current = null;
  }, [earlier]);

  // Grows with the text up to LINES_MAX. The height is measured at 'auto' and then set from the previous height so the
  // change animates instead of jumping.
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    const css = getComputedStyle(input);
    const line = parseFloat(css.lineHeight);
    const frame =
      parseFloat(css.paddingTop) +
      parseFloat(css.paddingBottom) +
      parseFloat(css.borderTopWidth) +
      parseFloat(css.borderBottomWidth);
    const previous = input.style.height;
    input.style.transition = 'none';
    input.style.height = 'auto';
    const content = input.scrollHeight + parseFloat(css.borderTopWidth) + parseFloat(css.borderBottomWidth);
    input.style.height = previous;
    void input.offsetHeight;
    input.style.transition = '';
    const target = expanded
      ? Math.min(Math.max(content, line * LINES_FOCUSED + frame), line * LINES_MAX + frame)
      : line + frame;
    input.style.height = `${target}px`;
    input.style.overflowY = content > target ? 'auto' : 'hidden';
  }, [draft, expanded, blocked]);

  useEffect(() => {
    if (conversationId && lastId && !closed) read({ conversationId, lastReadMessageId: lastId });
  }, [closed, conversationId, lastId, read]);

  const loadEarlier = async () => {
    if (!before || loadingEarlier) return;
    setLoadingEarlier(true);
    setEarlierError(false);
    try {
      const page = await getChatThread(companyId, before);
      if (currentBefore.current !== before) return;
      const list = listRef.current;
      keepBottomGap.current = list ? list.scrollHeight - list.scrollTop : null;
      setEarlier((prev) => ({
        messages: [...page.messages, ...(prev?.messages ?? [])],
        next: page.nextBeforeMessageId,
      }));
    } catch {
      setEarlierError(true);
    } finally {
      setLoadingEarlier(false);
    }
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!ready) return;
    const submittedVersion = draftVersion.current;
    followLatest.current = true;
    send.mutate(body, {
      onSuccess: () => {
        if (draftVersion.current === submittedVersion) setDraft('');
      },
    });
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isComposingKey(e)) submit(e);
  };

  return (
    <div className={styles.thread}>
      {messages.length === 0 && !send.isPending ? (
        <div className={styles.emptyThread}>
          <StateView title={t(blocked ? 'window.emptyBlocked' : 'window.empty')} />
        </div>
      ) : (
        <ScrollFade surface="subtle">
          <ol
            ref={listRef}
            className={styles.messages}
            aria-label={t('window.history')}
            onScroll={({ currentTarget: list }) => {
              followLatest.current = list.scrollHeight - list.clientHeight - list.scrollTop < 24;
            }}
          >
            {before && (
              <li className={styles.older}>
                <Button size="small" variant="secondary" onClick={loadEarlier} disabled={loadingEarlier}>
                  {loadingEarlier ? t('window.olderLoading') : t('window.older')}
                </Button>
                {earlierError && (
                  <p className="u-small" role="alert">
                    {t('window.olderError')}
                  </p>
                )}
              </li>
            )}
            {messages.map((m) => (
              <li key={m.id} className={styles.message} data-mine={m.mine || undefined}>
                <span className={styles.sender}>{m.mine ? t('window.you') : thread.company.name}</span>
                <p className={styles.bubble}>{m.body}</p>
                <time className={styles.muted} dateTime={m.createdAt}>
                  {formatDate(m.createdAt, true)}
                </time>
              </li>
            ))}
            {send.isPending && !messages.some((message) => message.id === sentId) && (
              <li className={styles.message} data-mine="true" aria-busy="true">
                <span className={styles.sender}>{t('window.sending')}</span>
                <p className={styles.bubble}>{send.variables}</p>
              </li>
            )}
          </ol>
        </ScrollFade>
      )}
      {closed ? (
        <div className={styles.closedBar} role="status">
          <p className="u-small">
            {t(thread.closedByCompanyId === companyId ? 'closed.byPartner' : 'closed.byMe', {
              name: thread.company.name,
              date: thread.closedAt ? formatDate(thread.closedAt, true) : '',
            })}{' '}
            {t(thread.canReopen ? 'closed.reopenHint' : 'closed.noReopen')}
          </p>
          {thread.canReopen && conversationId && (
            <Button
              size="small"
              variant="secondary"
              disabled={reopen.isPending}
              onClick={() => reopen.mutate(conversationId)}
            >
              {reopen.isPending ? t('closed.reopening') : t('closed.reopen')}
            </Button>
          )}
          <ErrorAlert error={reopen.error} ns="chat" />
        </div>
      ) : blocked ? (
        <p className={`u-small ${styles.closedBar}`} role="status">
          {blocked}
        </p>
      ) : (
        <form className={styles.composer} onSubmit={submit} noValidate>
          <div className={styles.composerRow}>
            <label htmlFor={inputId} className={styles.visuallyHidden}>
              {t('window.input')}
            </label>
            <textarea
              ref={inputRef}
              id={inputId}
              className={styles.input}
              rows={1}
              value={draft}
              maxLength={CHAT_MESSAGE_MAX}
              placeholder={t('window.placeholder')}
              aria-describedby={`${inputId}-hint`}
              enterKeyHint="send"
              onChange={(e) => {
                draftVersion.current += 1;
                setDraft(e.target.value);
              }}
              onKeyDown={onKeyDown}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
            />
            <Button
              variant="unstyled"
              type="submit"
              className={styles.send}
              disabled={!ready}
              aria-label={send.isPending ? t('window.sending') : t('window.send')}
              title={t('window.send')}
            >
              <svg
                aria-hidden="true"
                width={18}
                height={18}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </Button>
          </div>
          <span id={`${inputId}-hint`} className={styles.visuallyHidden}>
            {t('window.hint')}
          </span>
          <ErrorAlert error={send.error} ns="chat" />
        </form>
      )}
    </div>
  );
}
