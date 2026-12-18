import type { ErrorCode } from '@/shared/api/errorCode';

import type koAdmin from './locales/ko/admin.json';
import type koAuth from './locales/ko/auth.json';
import type koChat from './locales/ko/chat.json';
import type koCommon from './locales/ko/common.json';
import type koCompany from './locales/ko/company.json';
import type koConnection from './locales/ko/connection.json';
import type koIdentifier from './locales/ko/identifier.json';
import type koOnboarding from './locales/ko/onboarding.json';
import type { Messages } from './messages';

type Korean = {
  admin: typeof koAdmin;
  auth: typeof koAuth;
  chat: typeof koChat;
  common: typeof koCommon;
  company: typeof koCompany;
  connection: typeof koConnection;
  identifier: typeof koIdentifier;
  onboarding: typeof koOnboarding;
};

type GeneralTextCode =
  | 'INTERNAL_ERROR'
  | 'SERVICE_UNAVAILABLE'
  | 'CROSS_SITE_REQUEST'
  | 'BACKEND_UNAVAILABLE'
  | 'BACKEND_MISCONFIGURED'
  | 'BACKEND_TIMEOUT';

type ErrorKey<M> = {
  [N in keyof M]: M[N] extends { error: infer E } ? `${N & string}.${keyof E & string}` : never;
}[keyof M];
type CodeOf<K> = K extends `${string}.${infer C}` ? C : never;
type None<T extends never> = T;

export type ErrorTextChecks = [
  undefinedCode: None<Exclude<CodeOf<ErrorKey<Messages>>, ErrorCode>>,
  codeWithoutText: None<Exclude<ErrorCode, CodeOf<ErrorKey<Messages>> | GeneralTextCode>>,
  missingInKorean: None<Exclude<ErrorKey<Messages>, ErrorKey<Korean>>>,
  onlyInKorean: None<Exclude<ErrorKey<Korean>, ErrorKey<Messages>>>,
];
