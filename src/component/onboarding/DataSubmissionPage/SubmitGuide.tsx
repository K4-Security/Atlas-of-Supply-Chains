import { useTranslations } from 'next-intl';

import { useIdentifierVerified, useIdentityValid } from '@/hooks/identifier';
import { runtimeKey } from '@/i18n/runtimeKey';
import { ROUTES } from '@/shared/config';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';

import { submitBlocker } from '@/constants/onboarding';
import type { DataRequest } from '@/schema/onboarding';
import { DataGuideLink } from '../DataGuideLink';

/** What is left before the final submission, or what blocks it. blocked is a reason the items themselves cannot fix. */
export function SubmitGuide({ request, blocked }: { request: DataRequest; blocked: string | null }) {
  const t = useTranslations('onboarding');
  const identifierVerified = useIdentifierVerified();
  const identityValid = useIdentityValid();
  const names = (status: (item: DataRequest['items'][number]) => boolean) =>
    request.items
      .filter(status)
      .map((i) => (i.sampleCode ? t(runtimeKey(`sampleItem.${i.sampleCode}`)) : i.name))
      .join(', ');
  const { returned } = request;
  const blocker = submitBlocker(request);

  let text: string;
  if (blocked) text = blocked;
  else if (blocker === 'REQUIRED_MISSING')
    text = t('submission.guide.missing', { items: names((i) => i.required && i.status === 'MISSING') });
  else if (blocker === 'MISMATCH')
    text = t('submission.guide.mismatch', { items: names((i) => i.status === 'MISMATCH') });
  else if (blocker) text = t(`submission.blocked.${blocker}`);
  // Nothing saved since the return: the old links still pass the checks, so "ready" would be wrong.
  else if (returned && !request.items.some((i) => i.updatedAt && i.updatedAt > returned.at))
    text = t('submission.guide.returned');
  else text = t('submission.guide.ready');

  return (
    <div className="u-stack-xs">
      <p className="u-text" role="status">
        {text}
      </p>
      {(!identifierVerified || !identityValid) && (
        <div>
          <ButtonLink size="small" href={ROUTES.myCompany}>
            {t('common.checkMyCompany')}
          </ButtonLink>
        </div>
      )}
      <DataGuideLink />
    </div>
  );
}
