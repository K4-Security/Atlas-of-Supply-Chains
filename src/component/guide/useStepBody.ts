import { useTranslations } from 'next-intl';

import { TUTORIAL_PARTNER } from '@/constants/demo';
import { identifierDisplay } from '@/constants/identifier';
import type { GuideProgress } from '@/hooks/guide';
import { runtimeKey } from '@/i18n/runtimeKey';
import { useMeQuery } from '@/query/auth';

export function useStepBody(progress: GuideProgress, partnerReady: boolean): string {
  const t = useTranslations('common');
  const tAll = useTranslations();
  const { data: me } = useMeQuery();
  const partner = TUTORIAL_PARTNER.name;
  if (progress.step === 'verify') {
    const status = me ? identifierDisplay(me.company.identifierStatus, me.company.validity) : 'UNREGISTERED';
    // A running, failed or expired check says so instead of the general instruction.
    return tAll(
      runtimeKey(status === 'UNREGISTERED' ? 'common.gettingStarted.verify.body' : `identifier.banner.${status}`),
    );
  }
  if (progress.step === 'connect') {
    if (progress.pendingReceived > 0) return t('gettingStarted.connect.received', { count: progress.pendingReceived });
    // The demo partner accepts at once, so it is offered unless it is the company the user already waits on.
    if (progress.pendingSent) {
      return partnerReady && progress.pendingSent !== partner
        ? t('gettingStarted.connect.waiting', { company: progress.pendingSent, partner })
        : t('gettingStarted.connect.waitingOnly', { company: progress.pendingSent });
    }
    return partnerReady ? t('gettingStarted.connect.body', { partner }) : t('gettingStarted.connect.bodyAny');
  }
  return t('gettingStarted.request.body');
}
