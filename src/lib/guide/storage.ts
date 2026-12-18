import type { GuideHintId } from '@/constants/guide';

// What the user closed in the guide, per user and tab; progress itself always comes from the server.
const seenKey = (userId: string) => `asc:guide-seen:${userId}`;
const hintsKey = (userId: string) => `asc:guide-hints:${userId}`;

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const subscribeGuide = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const read = (key: string) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string | null) => {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // Storage unavailable (private mode etc.): the guide falls back to its defaults
  }
  emit();
};

/** The step whose dropdown the user closed in this tab; the next step opens it again. */
export const readGuideSeen = (userId: string) => read(seenKey(userId));
export const setGuideSeen = (userId: string, step: string) => write(seenKey(userId), step);

/** The hints closed in this tab, joined by commas so the snapshot compares by value. */
export const readClosedHints = (userId: string) => read(hintsKey(userId)) ?? '';

export const closeHints = (userId: string, hints: GuideHintId[]) => {
  const closed = readClosedHints(userId).split(',').filter(Boolean);
  write(hintsKey(userId), [...new Set([...closed, ...hints])].join(','));
};

export const reopenHints = (userId: string) => write(hintsKey(userId), null);

/** A sign-in starts a new visit, so the dropdown and the hints show again even in the same tab. */
export const resetGuide = (userId: string) => {
  write(seenKey(userId), null);
  reopenHints(userId);
};
