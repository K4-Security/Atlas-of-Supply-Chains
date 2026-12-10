import { createInstance, type i18n as I18nInstance, type Resource, type ThirdPartyModule } from 'i18next';

import common from './locales/en/common.json';
import intro from './locales/en/intro.json';
import auth from './locales/en/auth.json';
import nav from './locales/en/nav.json';
import company from './locales/en/company.json';
import identifier from './locales/en/identifier.json';
import onboarding from './locales/en/onboarding.json';
import network from './locales/en/network.json';
import connection from './locales/en/connection.json';
import dashboard from './locales/en/dashboard.json';
import notification from './locales/en/notification.json';
import chat from './locales/en/chat.json';

/** The UI is English only; the JSON files are its text catalog. Intl formatting uses this tag. */
export const LANG = 'en';

export const NAMESPACES = ['common', 'intro', 'auth', 'nav', 'company', 'identifier', 'dashboard', 'connection', 'network', 'onboarding', 'notification', 'chat'] as const;
export type Namespace = (typeof NAMESPACES)[number];
export const DEFAULT_NAMESPACE: Namespace = 'common';

const catalog = { common, intro, auth, nav, company, identifier, onboarding, network, connection, dashboard, notification, chat };
const resources: Resource = { [LANG]: catalog };

/** Values of one key group, for matching user-typed labels to codes. */
export const labelsOf = (ns: Namespace, group: string): Record<string, string> =>
  ((catalog[ns] as Record<string, unknown>)[group] ?? {}) as Record<string, string>;

/** Creates an isolated translator and optionally installs the React adapter before initialization. */
export const createI18n = (plugin?: ThirdPartyModule): I18nInstance => {
  const instance = createInstance();
  if (plugin) instance.use(plugin);
  void instance.init({
    resources,
    lng: LANG,
    fallbackLng: LANG,
    ns: [...NAMESPACES],
    defaultNS: DEFAULT_NAMESPACE,
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  return instance;
};

/** Translator for server components, which render outside the React i18n provider. */
export const fixedT = (ns: Namespace) => createI18n().getFixedT(LANG, ns);
