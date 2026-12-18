import type { GuideTargetId } from '@/constants/guide';

const ATTRIBUTE = 'data-guide-target';

/** Spread onto the element the guide points at; a falsy id leaves the element unmarked. */
export const guideTarget = (id: GuideTargetId | false | null | undefined) => (id ? { [ATTRIBUTE]: id } : {});

/** Selects the elements guideTarget(id) marked. */
export const guideSelector = (id: GuideTargetId) => `[${ATTRIBUTE}="${id}"]`;
