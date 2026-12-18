import { z } from 'zod';

import { companyDetailFields, requireKoreanBusinessNumber, signupCompanyBody } from '@/schema/company';
import { DISCLOSURE } from '@/constants/connection';
import { DEMO_GUEST_ID, isDemoGuestPassword } from '@/constants/demo';
import { IDENTITY_VALIDITY, IDENTIFIER_STATUS } from '@/constants/identifier';

export const COMPANY_ROLE = ['BUYER', 'SUPPLIER'] as const;
export type CompanyRole = (typeof COMPANY_ROLE)[number];

export const myCompanySchema = z.object({
  id: z.string(),
  name: z.string(),
  roles: z.array(z.enum(COMPANY_ROLE)),
  identifierStatus: z.enum(IDENTIFIER_STATUS),
  validity: z.enum(IDENTITY_VALIDITY).nullable().default(null),
  disclosure: z.enum(DISCLOSURE).nullable().default(null),
});

export const meSchema = z.object({
  kind: z.literal('company'),
  user: z.object({
    id: z.string(),
    email: z.string(),
  }),
  company: myCompanySchema,
});

export type Me = z.infer<typeof meSchema>;
export type MyCompany = z.infer<typeof myCompanySchema>;

// Sign-in also accepts older plain ids that are not email addresses; sign-up still requires one
export const loginInputSchema = z.object({
  email: z.string().trim().min(1, 'validation.required'),
  password: z.string().min(1, 'validation.required'),
});
export type LoginInput = z.infer<typeof loginInputSchema>;

const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

// TODO(demo): Demo guest IDs and their password exception skip the email and password rules; remove before production.
const signupId = (message?: string) =>
  z
    .string()
    .trim()
    .refine((v) => DEMO_GUEST_ID.test(v) || z.email().max(254).safeParse(v).success, message);
const validSignupPassword = (id: string, password: string) =>
  PASSWORD_RULE.test(password) || isDemoGuestPassword(id, password);

export const signupInputSchema = z
  .object({
    email: signupId('validation.email'),
    password: z.string().min(1, 'validation.required'),
    passwordConfirm: z.string().min(1, 'validation.required'),
    ...companyDetailFields.shape,
    agreeService: z.boolean().refine((v) => v, 'validation.agreeRequired'),
    agreePrivacy: z.boolean().refine((v) => v, 'validation.agreeRequired'),
  })
  .superRefine((v, ctx) => {
    if (v.password && !validSignupPassword(v.email, v.password))
      ctx.addIssue({ code: 'custom', path: ['password'], message: 'validation.passwordRule' });
    if (v.passwordConfirm && v.passwordConfirm !== v.password)
      ctx.addIssue({ code: 'custom', path: ['passwordConfirm'], message: 'validation.passwordMismatch' });
    requireKoreanBusinessNumber(v, ctx);
  });
export type SignupInput = z.infer<typeof signupInputSchema>;

export const EMPTY_SIGNUP: SignupInput = {
  email: '',
  password: '',
  passwordConfirm: '',
  name: '',
  country: 'KR',
  businessNumber: '',
  representativeName: '',
  openingDate: '',
  address: '',
  agreeService: false,
  agreePrivacy: false,
};

export const inviteSchema = z.object({
  code: z.string(),
  inviterCompanyName: z.string().nullable(),
});
export type Invite = z.infer<typeof inviteSchema>;

export const signupBody = z
  .strictObject({
    email: signupId(),
    password: z.string().min(1),
    inviteCode: z.string().optional(),
    company: signupCompanyBody,
    vleiCredential: z.string().optional(),
  })
  .refine((v) => validSignupPassword(v.email, v.password), { path: ['password'] });
export type SignupBody = z.input<typeof signupBody>;
