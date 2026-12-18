'use client';

import { useTranslations } from 'next-intl';

import { useClosedHints, type GuideProgress } from '@/hooks/guide';
import { useIdentifierResultQuery } from '@/query/identifier';

import { TUTORIAL_PARTNER } from '@/constants/demo';
import { companyDetailTarget, GUIDE_STEPS, identifierTarget, type GuideStep } from '@/constants/guide';
import { ACTIVE_IDENTIFIER_ITEMS, type ActiveIdentifierItem } from '@/constants/identifier';
import { closeHints } from '@/lib/guide/storage';
import type { IdentifierResult } from '@/schema/identifier';
import { Spotlight, type SpotlightTarget } from '../Spotlight';

type Props = { userId: string; progress: GuideProgress; partnerReady: boolean };

export function StepHint({ userId, progress, partnerReady }: Props) {
  if (progress.step === 'verify') return <VerifyHint userId={userId} />;
  if (progress.step === 'connect')
    return <ConnectHint userId={userId} progress={progress} partnerReady={partnerReady} />;
  return <RequestHint userId={userId} />;
}

/** Add on the LEI row while nothing is entered, else Verify on the first entered identifier that has not passed. */
const nextIdentifier = (result: IdentifierResult): { kind: 'add' | 'verify'; item: ActiveIdentifierItem } | null => {
  const entered = ACTIVE_IDENTIFIER_ITEMS.filter((item) => result.items.some((s) => s.item === item && s.value));
  if (!entered.length) return { kind: 'add', item: 'LEI' };
  const item = entered.find((i) => result.items.some((s) => s.item === i && s.result !== 'PASSED'));
  return item ? { kind: 'verify', item } : null;
};

function VerifyHint({ userId }: { userId: string }) {
  const t = useTranslations('identifier');
  const { data } = useIdentifierResultQuery();
  const next = data ? nextIdentifier(data) : null;
  if (!next) return null;
  const item = t(`item.${next.item}`);
  return (
    <Hint
      userId={userId}
      step="verify"
      targets={[
        {
          id: identifierTarget(next.kind, next.item),
          hint: next.kind,
          title: t(`guide.${next.kind}.title`, { item }),
          body: t(`guide.${next.kind}.body`, { item }),
          // Verify opens no dialog, so the press itself closes the hint.
          closeOnClick: next.kind === 'verify',
        },
      ]}
    />
  );
}

function ConnectHint({ userId, progress, partnerReady }: Props) {
  const t = useTranslations('common');
  const partner = TUTORIAL_PARTNER.name;
  const copy = (key: 'search' | 'searchAny' | 'partnerDetail' | 'resultsAny' | 'reviewConnection') => ({
    title: t(`gettingStarted.spot.${key}.title`, { partner }),
    body: t(`gettingStarted.spot.${key}.body`, { partner }),
  });
  const usePartner = partnerReady && progress.pendingSent !== partner;
  const targets: SpotlightTarget[] =
    progress.pendingReceived > 0
      ? [{ id: 'review-connection', hint: 'review', ...copy('reviewConnection') }]
      : [
          usePartner
            ? { id: companyDetailTarget(TUTORIAL_PARTNER.id), hint: 'result', ...copy('partnerDetail') }
            : { id: 'company-results', hint: 'result', ...copy('resultsAny') },
          { id: 'company-search', hint: 'search', ...copy(usePartner ? 'search' : 'searchAny') },
        ];
  return <Hint userId={userId} step="connect" targets={targets} />;
}

function RequestHint({ userId }: { userId: string }) {
  const t = useTranslations('common');
  return (
    <Hint
      userId={userId}
      step="request"
      targets={[
        {
          id: 'request-data',
          hint: 'request',
          title: t('gettingStarted.spot.requestData.title'),
          body: t('gettingStarted.spot.requestData.body'),
        },
      ]}
    />
  );
}

function Hint({ userId, step, targets }: { userId: string; step: GuideStep; targets: SpotlightTarget[] }) {
  const t = useTranslations('common');
  const closed = useClosedHints(userId);
  if (closed === undefined) return null;
  return (
    <Spotlight
      step={t('gettingStarted.stepShort', { current: GUIDE_STEPS.indexOf(step) + 1, total: GUIDE_STEPS.length })}
      targets={targets}
      closed={closed.split(',')}
      onClose={(hint) => closeHints(userId, hint === 'result' ? ['search', 'result'] : [hint])}
    />
  );
}
