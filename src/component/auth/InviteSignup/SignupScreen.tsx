'use client';

import Link from 'next/link';
import { Trans, useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { InfoIcon } from '@/shared/ui/icons';

import type { Invite } from '@/schema/auth';
import { AuthPage } from '../AuthPage';
import { SignupForm } from './SignupForm';

export function SignupScreen({ invite }: { invite?: Invite }) {
  return (
    <AuthPage>
      <SignupForm invite={invite} notice={invite && <InviterNotice company={invite.inviterCompanyName} />} footer={<LoginLink />} />
    </AuthPage>
  );
}

function InviterNotice({ company }: { company: string | null }) {
  const { t } = useTranslation('auth');
  return (
    <p className="u-notice">
      <InfoIcon aria-hidden="true" width={20} height={20} />
      <span>
        {company ? (
          <Trans
            t={t}
            i18nKey="invite.invitedBy"
            values={{ company }}
            components={{ company: <strong className="u-primary" /> }}
          />
        ) : (
          t('invite.invitedAnonymous')
        )}
      </span>
    </p>
  );
}

function LoginLink() {
  const { t } = useTranslation('auth');
  return (
    <p>
      {t('invite.haveAccount')}{' '}
      <Link href={ROUTES.login} className="u-link">
        {t('login.title')}
      </Link>
    </p>
  );
}
