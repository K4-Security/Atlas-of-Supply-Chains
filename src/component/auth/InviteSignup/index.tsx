'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { useInviteQuery } from '@/query/auth';
import { isTransient } from '@/shared/lib/errorCause';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Spinner } from '@/shared/ui/Spinner';

import { AuthCard } from '../AuthCard';
import { AuthPage } from '../AuthPage';
import { SignupScreen } from './SignupScreen';

export function InviteSignup() {
  const { code } = useParams<{ code: string }>();
  const { t } = useTranslation('common');
  const invite = useInviteQuery(code);

  if (invite.isPending) return <Spinner label={t('state.loading')} layout="page" />;
  if (invite.isError) return <InvalidInvite error={invite.error} onRetry={() => void invite.refetch()} />;

  return <SignupScreen invite={{ code, inviterCompanyName: invite.data.inviterCompanyName }} />;
}

export function Signup() {
  return <SignupScreen />;
}

function InvalidInvite({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { t } = useTranslation('auth');

  return (
    <AuthPage>
      <AuthCard title={t('invite.invalidTitle')}>
        {isTransient(error) ? <ErrorState error={error} ns="auth" onRetry={onRetry} /> : <ErrorAlert error={error} ns="auth" />}
        <div className="u-cluster">
          <Link href={ROUTES.login} className="u-link-touch">
            {t('invite.goToLogin')}
          </Link>
          <Link href={ROUTES.signup} className="u-link-touch">
            {t('invite.signupWithout')}
          </Link>
        </div>
      </AuthCard>
    </AuthPage>
  );
}
