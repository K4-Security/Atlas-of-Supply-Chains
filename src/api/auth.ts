import { z } from 'zod';
import { apiRequest } from '@/shared/api/client';
import { getIdentifierResult } from '@/api/identifier';
import { meSchema, type SignupBody, type SignupInput, inviteSchema, type LoginInput } from '@/schema/auth';
import { toCompanyBody } from '@/schema/company';
import { adminSessionSchema } from '@/schema/admin';

/** Registers a company account and optionally associates it with the supplied invite code. */
export const createAccount = async ({ input, inviteCode }: { input: SignupInput; inviteCode?: string }) => {
  const { email, password, name, country, businessNumber, representativeName, openingDate, address } = input;
  const body: SignupBody = {
    email,
    password,
    inviteCode,
    company: toCompanyBody({ name, country, businessNumber, representativeName, openingDate, address }),
  };
  const me = await apiRequest('/auth/signup', { method: 'POST', body, schema: meSchema, skipAuthRedirect: true });
  const identifier = inviteCode ? await getIdentifierResult().catch(() => null) : null;
  return { me, connectedCompanyName: identifier?.autoConnection?.companyName ?? null };
};

/** Resolves an invitation code before sign-in. */
export const getInvite = (code: string) =>
  apiRequest(`/invites/${encodeURIComponent(code)}`, { schema: inviteSchema, skipAuthRedirect: true });

/** Reads the current session. An empty response represents a signed-out visitor. */
export const getMe = () => apiRequest('/auth/me', { schema: meSchema.nullable(), skipAuthRedirect: true });

/** Signs in a company, or an operator when the server recognises operator credentials. */
export const login = (input: LoginInput) =>
  apiRequest('/auth/login', {
    method: 'POST',
    body: input,
    schema: z.discriminatedUnion('kind', [meSchema, adminSessionSchema]),
    skipAuthRedirect: true,
  });

/** Ends the current session and expects an empty response. */
export const logout = () => apiRequest('/auth/logout', { method: 'POST', schema: z.null(), skipAuthRedirect: true });
