'use client';

import { useTranslations } from 'next-intl';

import { ROUTES } from '@/shared/config';
import { Icon } from '@/shared/ui/Icon';

import type { Invite } from '@/schema/auth';
import { AuthPage } from '../AuthPage';
import { SignupForm } from './SignupForm';
import { Link } from '@/i18n/navigation';

export function SignupScreen({ invite }: { invite?: Invite }) {
  return (
    <AuthPage>
      <SignupForm
        invite={invite}
        notice={invite && <InviterNotice company={invite.inviterCompanyName} />}
        footer={<LoginLink />}
      />
    </AuthPage>
  );
}

function InviterNotice({ company }: { company: string | null }) {
  const t = useTranslations('auth');
  return (
    <p className="u-notice">
      <Icon name="info" size="md" />
      <span>
        {company
          ? t.rich('invite.invitedBy', { company, b: (chunks) => <strong className="u-primary">{chunks}</strong> })
          : t('invite.invitedAnonymous')}
      </span>
    </p>
  );
}

function LoginLink() {
  const t = useTranslations('auth');
  return (
    <p>
      {t('invite.haveAccount')}{' '}
      <Link href={ROUTES.login} className="u-link">
        {t('login.title')}
      </Link>
    </p>
  );
}
