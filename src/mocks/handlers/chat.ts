import { http, HttpResponse } from 'msw/http';

import { CHAT_LIST_PAGE_SIZE, CHAT_PAGE_SIZE, CHAT_STATUS, chatReadBody, MESSAGE_ID } from '@/schema/chat';

import { getDb, saveDb } from '../db';
import { chatSendBody } from '../schemas';
import { chatPairKey, type MockConversation, type MockDb, type MockMessage } from '../types';
import { api, currentConnection, errorResponse, readBody, requireMyCompany } from './utils';

const otherOf = (conv: MockConversation, meId: string) =>
  conv.companyIds[0] === meId ? conv.companyIds[1] : conv.companyIds[0];

const partyOf = (db: MockDb, id: string) => {
  const company = db.companies.find((c) => c.id === id);
  return { id, name: company?.name ?? db.withdrawn?.[id] ?? id, did: company?.identifiers.did ?? null };
};

/** Only connected companies can send; a former partner keeps read-only history. */
const connectionBlock = (db: MockDb, meId: string, otherId: string) => {
  if (!db.companies.some((c) => c.id === otherId)) return 'UNAVAILABLE' as const;
  const conn = currentConnection(db, meId, otherId);
  if (conn?.status === 'CONNECTED') return null;
  return conn?.disconnectedAt ? ('DISCONNECTED' as const) : ('NOT_CONNECTED' as const);
};

/** A left company outranks a closed room, which outranks the connection state. */
const sendBlock = (db: MockDb, meId: string, otherId: string, conv: MockConversation | undefined) => {
  const block = connectionBlock(db, meId, otherId);
  return block !== 'UNAVAILABLE' && conv?.status === 'CLOSED' ? ('CLOSED' as const) : block;
};

const closure = (conv: MockConversation | undefined) => ({
  status: conv?.status ?? 'ACTIVE',
  closedAt: conv?.closedAt ?? null,
  closedByCompanyId: conv?.closedBy ?? null,
});

const toMessage = (m: MockMessage, meId: string) => ({
  id: m.id,
  conversationId: m.conversationId,
  senderCompanyId: m.senderCompanyId,
  mine: m.senderCompanyId === meId,
  body: m.body,
  createdAt: m.createdAt,
});

const nextId = (rows: { id: string }[]) => String(rows.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1);

const messagesOf = (db: MockDb, conversationId: string) =>
  db.messages.filter((m) => m.conversationId === conversationId).sort((a, b) => Number(a.id) - Number(b.id));

const unreadOf = (db: MockDb, conv: MockConversation, meId: string) => {
  const read = Number(conv.lastReadMessageId[meId] ?? 0);
  return db.messages.filter((m) => m.conversationId === conv.id && m.senderCompanyId !== meId && Number(m.id) > read)
    .length;
};

const findRoom = (db: MockDb, a: string, b: string) => db.conversations.find((c) => c.pairKey === chatPairKey(a, b));

const toThread = (db: MockDb, meId: string, otherId: string, before: number | null) => {
  const conv = findRoom(db, meId, otherId);
  const blocked = sendBlock(db, meId, otherId, conv);
  const canReopen = conv?.status === 'CLOSED' && connectionBlock(db, meId, otherId) === null;
  const partner = blocked === null || canReopen ? db.companies.find((company) => company.id === otherId) : undefined;
  const representativeName = partner?.representativeName || null;
  const loginEmail = partner?.email?.includes('@') ? partner.email : null;
  const older = conv ? messagesOf(db, conv.id).filter((m) => before === null || Number(m.id) < before) : [];
  const page = older.slice(-CHAT_PAGE_SIZE);
  return {
    conversationId: conv?.id ?? null,
    company: partyOf(db, otherId),
    contact: representativeName || loginEmail ? { representativeName, loginEmail } : null,
    canSend: blocked === null,
    blockedReason: blocked,
    ...closure(conv),
    canReopen,
    messages: page.map((m) => toMessage(m, meId)),
    nextBeforeMessageId: older.length > page.length ? page[0].id : null,
  };
};

/** Mock chat routes. Closed rooms are excluded from the default unread badge and can be listed with `status=CLOSED`. */
export const chatHandlers = [
  http.get(api('/chats'), ({ request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const params = new URL(request.url).searchParams;
    const raw = params.getAll('status');
    const status = raw[0] ?? 'ACTIVE';
    const before = params.getAll('before');
    const cursor = before[0]?.match(/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z)\|([1-9]\d{0,19})$/);
    if (
      before.length > 1 ||
      (before.length &&
        (!cursor ||
          !Number.isFinite(Date.parse(cursor[1])) ||
          new Date(cursor[1]).toISOString() !== cursor[1] ||
          BigInt(cursor[2]) > BigInt('18446744073709551615')))
    ) {
      return errorResponse(400, 'INVALID_INPUT');
    }
    if (raw.length > 1 || !(CHAT_STATUS as readonly string[]).includes(status))
      return errorResponse(400, 'INVALID_INPUT');
    const items = db.conversations
      .filter((c) => c.companyIds.includes(me.id) && c.status === status)
      .map((conv) => {
        const otherId = otherOf(conv, me.id);
        const last = messagesOf(db, conv.id).at(-1);
        const blocked = sendBlock(db, me.id, otherId, conv);
        return {
          conversationId: conv.id,
          company: partyOf(db, otherId),
          lastMessage: last ? toMessage(last, me.id) : null,
          unreadCount: unreadOf(db, conv, me.id),
          canSend: blocked === null,
          blockedReason: blocked,
          ...closure(conv),
          updatedAt: last?.createdAt ?? conv.createdAt,
        };
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || Number(b.conversationId) - Number(a.conversationId));
    const eligible = cursor
      ? items.filter(
          (item) =>
            item.updatedAt < cursor[1] ||
            (item.updatedAt === cursor[1] && BigInt(item.conversationId) < BigInt(cursor[2])),
        )
      : items;
    const page = eligible.slice(0, CHAT_LIST_PAGE_SIZE);
    const last = page.at(-1);
    return HttpResponse.json({
      items: page,
      nextCursor: eligible.length > page.length && last ? `${last.updatedAt}|${last.conversationId}` : null,
      unreadCount: status === 'ACTIVE' && !cursor ? items.reduce((sum, item) => sum + item.unreadCount, 0) : 0,
    });
  }),

  // The room is looked up by company, so the network panel and the chat menu land in the same one.
  http.get(api('/chats/companies/:companyId'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const raw = new URL(request.url).searchParams.getAll('beforeMessageId');
    if (raw.length > 1 || (raw.length === 1 && !MESSAGE_ID.test(raw[0]))) return errorResponse(400, 'INVALID_INPUT');
    const otherId = String(params.companyId);
    if (otherId === me.id || (!db.companies.some((c) => c.id === otherId) && !findRoom(db, me.id, otherId)))
      return errorResponse(404, 'NOT_FOUND');
    return HttpResponse.json(toThread(db, me.id, otherId, raw.length ? Number(raw[0]) : null));
  }),

  http.post(api('/chats/companies/:companyId/messages'), async ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const body = await readBody(request, chatSendBody);
    if (body instanceof Response) return body;
    const otherId = String(params.companyId);
    if (otherId === me.id || !db.companies.some((c) => c.id === otherId)) return errorResponse(404, 'NOT_FOUND');
    let conv = findRoom(db, me.id, otherId);
    const blocked = sendBlock(db, me.id, otherId, conv);
    if (blocked) return errorResponse(409, `CHAT_${blocked}`);
    const at = new Date().toISOString();
    if (!conv) {
      conv = {
        id: nextId(db.conversations),
        pairKey: chatPairKey(me.id, otherId),
        companyIds: [me.id, otherId],
        createdAt: at,
        lastReadMessageId: {},
        status: 'ACTIVE',
        closedAt: null,
        closedBy: null,
      };
      db.conversations.push(conv);
    }
    const message: MockMessage = {
      id: nextId(db.messages),
      conversationId: conv.id,
      senderCompanyId: me.id,
      body: body.body,
      createdAt: at,
    };
    db.messages.push(message);
    saveDb();
    return HttpResponse.json(toMessage(message, me.id), { status: 201 });
  }),

  // Preserve the newest read position when a client submits an older update.
  http.post(api('/chats/:conversationId/read'), async ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const body = await readBody(request, chatReadBody);
    if (body instanceof Response) return body;
    const conv = db.conversations.find((c) => c.id === params.conversationId && c.companyIds.includes(me.id));
    if (
      !conv ||
      !db.messages.some((m) => m.conversationId === conv.id && Number(m.id) === Number(body.lastReadMessageId))
    )
      return errorResponse(404, 'NOT_FOUND');
    conv.lastReadMessageId[me.id] = String(
      Math.max(Number(conv.lastReadMessageId[me.id] ?? 0), Number(body.lastReadMessageId)),
    );
    saveDb();
    return new HttpResponse(null, { status: 204 });
  }),

  // Either company closes the room for both; closing again keeps the first closedAt and closedBy.
  http.post(api('/chats/:conversationId/close'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const conv = db.conversations.find((c) => c.id === params.conversationId && c.companyIds.includes(me.id));
    if (!conv) return errorResponse(404, 'NOT_FOUND');
    if (conv.status === 'ACTIVE') {
      Object.assign(conv, { status: 'CLOSED', closedAt: new Date().toISOString(), closedBy: me.id });
      saveDb();
    }
    return new HttpResponse(null, { status: 204 });
  }),

  // Reopening needs the same connection a new message needs; reopening an open room is a no-op.
  http.post(api('/chats/:conversationId/reopen'), ({ params, request }) => {
    const db = getDb();
    const me = requireMyCompany(request, db);
    if (me instanceof Response) return me;
    const conv = db.conversations.find((c) => c.id === params.conversationId && c.companyIds.includes(me.id));
    if (!conv) return errorResponse(404, 'NOT_FOUND');
    const blocked = connectionBlock(db, me.id, otherOf(conv, me.id));
    if (blocked) return errorResponse(409, `CHAT_${blocked}`);
    if (conv.status === 'CLOSED') {
      Object.assign(conv, { status: 'ACTIVE', closedAt: null, closedBy: null });
      saveDb();
    }
    return new HttpResponse(null, { status: 204 });
  }),
];
