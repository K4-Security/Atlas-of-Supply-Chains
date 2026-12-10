import { http, HttpResponse } from 'msw/http';

import { getDb, saveDb } from '../db';
import { businessNumberTaken, registerCompany, verifyBusiness } from './company';
import { demoVleiReason, loginBody } from '../schemas';

import { identifierBlocked, settleIdentifiers } from './identifier';
import { signupBody } from '@/schema/auth';

import { api, clearSessionCookie, errorResponse, getSessionCompany, hasSessionCookie, readBody, revokeSession, sessionCookie, toMe } from './utils';


/** Mock sign-in and registration routes. Session cookies refer to process-local accounts and sessions. */
export const authHandlers = [
  http.post(api('/auth/login'), async ({ request }) => {
    const body = await readBody(request, loginBody);
    if (body instanceof Response) return body;
    const { password } = body;
    const email = body.email.trim().toLocaleLowerCase();
    const db = getDb();
    const company = db.companies.find((c) => c.email !== null && c.email === email && c.password === password);
    if (!company) return errorResponse(401, 'INVALID_CREDENTIALS');
    return HttpResponse.json(toMe(company), { headers: { 'Set-Cookie': sessionCookie(request, db, company.id) } });
  }),

  http.post(api('/auth/logout'), ({ request }) => {
    revokeSession(request);
    return new HttpResponse(null, { status: 204, headers: { 'Set-Cookie': clearSessionCookie() } });
  }),

  // No cookie: nobody signed in (204). A cookie for a gone or expired session: 401 once, cookie cleared.
  http.get(api('/auth/me'), ({ request }) => {
    if (!hasSessionCookie(request)) return new HttpResponse(null, { status: 204 });
    const db = getDb();
    const company = getSessionCompany(request, db);
    if (!company) return HttpResponse.json({ code: 'UNAUTHENTICATED', message: 'UNAUTHENTICATED' }, { status: 401, headers: { 'Set-Cookie': clearSessionCookie() } });
    if (settleIdentifiers(db, company)) saveDb();
    return HttpResponse.json(toMe(company));
  }),

  http.post(api('/auth/signup'), async ({ request }) => {
    const db = getDb();
    const body = await readBody(request, signupBody);
    if (body instanceof Response) return body;
    const { password, inviteCode, company } = body;
    const email = body.email.trim().toLocaleLowerCase();
    const invite = inviteCode === undefined ? null : db.invites.find((i) => i.code === inviteCode);
    if (invite === undefined) return errorResponse(404, 'INVITE_NOT_FOUND');
    if (db.companies.some((c) => c.email === email)) return errorResponse(409, 'EMAIL_TAKEN');
    // Same rule as the Go API: a name or at least one identifier. The web client always sends a name now; identifiers
    // here are only for older clients and are otherwise registered on the identity verification page.
    if (!company.name && !company.lei && !company.did && !company.gln) return errorResponse(400, 'INVALID_INPUT');
    const unverified = identifierBlocked(company);
    if (unverified) return unverified;
    if (body.vleiCredential !== undefined && demoVleiReason(body.vleiCredential, company.lei)) return errorResponse(422, 'IDENTIFIER_NOT_VERIFIED');
    const business = await verifyBusiness(company);
    if (business instanceof Response) return business;
    if (invite && !db.invites.includes(invite)) return errorResponse(404, 'INVITE_NOT_FOUND');
    if (db.companies.some((c) => c.email === email)) return errorResponse(409, 'EMAIL_TAKEN');
    if (businessNumberTaken(db, company)) return errorResponse(409, 'BUSINESS_NUMBER_TAKEN');

    const account = registerCompany(db, { email, password, invitedByCompanyId: invite?.inviterCompanyId }, company, business);
    saveDb();
    return HttpResponse.json(toMe(account), { status: 201, headers: { 'Set-Cookie': sessionCookie(request, db, account.id) } });
  }),
];
