import admin from './locales/en/admin.json';
import auth from './locales/en/auth.json';
import chat from './locales/en/chat.json';
import common from './locales/en/common.json';
import company from './locales/en/company.json';
import connection from './locales/en/connection.json';
import dashboard from './locales/en/dashboard.json';
import identifier from './locales/en/identifier.json';
import intro from './locales/en/intro.json';
import nav from './locales/en/nav.json';
import network from './locales/en/network.json';
import notification from './locales/en/notification.json';
import onboarding from './locales/en/onboarding.json';

import type { Locale } from './config';

/** English is the source language: it defines the message shape and fills keys other locales lack. */
export const en = {
  common,
  intro,
  auth,
  nav,
  company,
  identifier,
  dashboard,
  connection,
  network,
  onboarding,
  notification,
  chat,
  admin,
};
export type Messages = typeof en;

type Namespace = keyof Messages;
const namespaces = Object.keys(en) as Namespace[];

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const mergeOver = (base: unknown, override: unknown): unknown => {
  if (!isObject(base) || !isObject(override)) return typeof override === typeof base ? override : base;
  return Object.fromEntries(
    Object.keys(base).map((key) => [key, key in override ? mergeOver(base[key], override[key]) : base[key]]),
  );
};

// A locale may lack whole namespace files while it is being translated; English covers them.
const loadNamespace = async (locale: Locale, ns: Namespace): Promise<unknown> => {
  try {
    return (await import(`./locales/${locale}/${ns}.json`)).default;
  } catch {
    return undefined;
  }
};

/** Messages for a locale, laid over English so missing keys render the English text. */
export const loadMessages = async (locale: Locale): Promise<Messages> => {
  if (locale === 'en') return en;
  const loaded = await Promise.all(
    namespaces.map(async (ns) => [ns, mergeOver(en[ns], await loadNamespace(locale, ns))] as const),
  );
  return Object.fromEntries(loaded) as Messages;
};
