import { readFileSync } from 'node:fs';
import path from 'node:path';

import type { MockDb } from './types';

type MockGlobal = typeof globalThis & { __ascMockDb?: MockDb; __ascMockDbVersion?: number };

// Raise it when the files in public/mock-db or MockDb change, so a running dev server reloads the seed.
const SEED_VERSION = 5;

const TABLES = [
  'companies',
  'connections',
  'invites',
  'notifications',
  'dataRequests',
  'conversations',
  'messages',
] as const;
type Table = (typeof TABLES)[number];

const SEED_DIR = path.join(process.cwd(), 'public', 'mock-db');
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;
/** Dates that belong to the company, not to the demo timeline. */
const FIXED_DATES = new Set(['openingDate']);

const readJson = (name: string): unknown => JSON.parse(readFileSync(path.join(SEED_DIR, `${name}.json`), 'utf8'));

// Shift fixture dates relative to generatedAt so records retain their age each time the seed loads.
// Calendar dates move in whole days, with company opening dates kept as recorded.
const shiftTimes = (value: unknown, by: number, key = ''): unknown => {
  if (typeof value === 'string') {
    if (ISO_DATETIME.test(value)) return new Date(Date.parse(value) + by).toISOString();
    if (ISO_DATE.test(value) && !FIXED_DATES.has(key))
      return new Date(Date.parse(value) + Math.floor(by / DAY) * DAY).toISOString().slice(0, 10);
    return value;
  }
  if (Array.isArray(value)) return value.map((v) => shiftTimes(v, by, key));
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shiftTimes(v, by, k)]));
  return value;
};

const loadSeed = (): MockDb => {
  const { generatedAt } = readJson('meta') as { generatedAt: string };
  const by = Math.max(0, Date.now() - Date.parse(generatedAt));
  const tables = Object.fromEntries(TABLES.map((t) => [t, shiftTimes(readJson(t), by)])) as Pick<MockDb, Table>;
  // A seeded check has no timer of its own; it is due at once, as the Go worker settles it at startup.
  for (const company of tables.companies)
    if (company.identifierStatus === 'VERIFYING') company.identifierSettleAt ??= Date.now();
  return { sessions: new Map(), adminSessions: new Map(), ...tables };
};

/**
 * Returns the mock database for the current server process.
 *
 * @remarks
 * The initial tables are loaded from the read-only JSON fixtures. Mutations and sessions are memory-only.
 * Restart the server or bump `SEED_VERSION` to reload the seed and reset sessions.
 */
export const getDb = (): MockDb => {
  const g = globalThis as MockGlobal;
  if (!g.__ascMockDb || g.__ascMockDbVersion !== SEED_VERSION) {
    g.__ascMockDb = loadSeed();
    g.__ascMockDbVersion = SEED_VERSION;
  }
  return g.__ascMockDb;
};

/** Persistence hook for mock mutations. The demo keeps changes in memory and never writes fixtures. */
export const saveDb = () => {};

export const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
