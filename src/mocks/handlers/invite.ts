import { http, HttpResponse } from 'msw/http';

import { getDb, newId, saveDb } from '../db';

import { api, errorResponse, getSessionCompany } from './utils';

/** Mock invite lookup backed by the current in-memory invite records. */
export const inviteHandlers = [
  http.get(api('/invites/:code'), ({ params }) => {
    const db = getDb();
    const invite = db.invites.find((i) => i.code === params.code);
    if (!invite) return errorResponse(404, 'INVITE_NOT_FOUND');
    const inviter = db.companies.find((c) => c.id === invite.inviterCompanyId);
    return HttpResponse.json({ code: invite.code, inviterCompanyName: inviter?.name ?? null });
  }),

  http.get(api('/companies/me/invite-link'), ({ request }) => {
    const db = getDb();
    const company = getSessionCompany(request, db);
    if (!company) return errorResponse(401, 'UNAUTHENTICATED');

    let invite = db.invites.find((i) => i.inviterCompanyId === company.id);
    if (!invite) {
      invite = { code: newId('invite'), inviterCompanyId: company.id, createdAt: new Date().toISOString() };
      db.invites.push(invite);
      saveDb();
    }
    return HttpResponse.json({ code: invite.code });
  }),
];
