import { z } from 'zod';

import type { SignupInput } from '@/schema/auth';

/** Persistable form values scoped to one registration flow. */
export type SignupDraft = {
  values: Partial<Omit<SignupInput, 'password' | 'passwordConfirm'>>;
};

const keyOf = (inviteCode?: string) => `asc:signup-draft:${inviteCode ?? ''}`;

// Drafts saved before sign-up dropped its identifier step also carry step, identifierType, lei, did, gln and verified:
// z.object strips those keys, so an old draft still restores what was typed.
const draftSchema = z.object({
  values: z
    .object({
      email: z.string(),
      name: z.string(),
      country: z.string(),
      businessNumber: z.string(),
      representativeName: z.string(),
      openingDate: z.string(),
      address: z.string(),
      agreeService: z.boolean(),
      agreePrivacy: z.boolean(),
    })
    .partial(),
});

/** Restores the browser's saved draft for the given invite or public registration. */
export const readSignupDraft = (inviteCode?: string): SignupDraft | null => {
  try {
    const raw = sessionStorage.getItem(keyOf(inviteCode));
    const result = raw ? draftSchema.safeParse(JSON.parse(raw)) : null;
    return result?.success ? result.data : null;
  } catch {
    return null;
  }
};

/** Persists the draft in the scope of the selected invite or public registration. */
export const saveSignupDraft = (inviteCode: string | undefined, draft: SignupDraft) => {
  try {
    const values: Partial<SignupInput> = { ...draft.values };
    delete values.password;
    delete values.passwordConfirm;
    sessionStorage.setItem(keyOf(inviteCode), JSON.stringify({ values }));
  } catch {
    // Storage unavailable (private mode etc.): continue without saving
  }
};

/** Removes the saved draft associated with the supplied registration context. */
export const clearSignupDraft = (inviteCode?: string) => {
  try {
    sessionStorage.removeItem(keyOf(inviteCode));
  } catch {}
};
