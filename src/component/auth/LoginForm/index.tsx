'use client';

import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/shared/config';
import { DEMO_PREFILL, GUEST_LOGIN } from '@/constants/demo';
import { useLoginMutation } from '@/query/auth';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';

import { AuthCard } from '../AuthCard';
import { AuthPage } from '../AuthPage';
import { CredentialsForm } from '../CredentialsForm';
import { SessionNotice } from './SessionNotice';

/** Signs in the visitor and resolves the allowed post-login destination. */
export function LoginForm() {
  const { t } = useTranslation('auth');
  const mutation = useLoginMutation();

  return (
    <AuthPage>
      <AuthCard
        title={t('login.title')}
        notice={<SessionNotice />}
        description={<p>{t('login.description')}</p>}
        footer={
          <div className="u-stack-sm">
            <p>{t('login.noAccount')}</p>
            <ButtonLink href={ROUTES.signup} size="large" fullWidth>
              {t('login.signup')}
            </ButtonLink>
          </div>
        }
      >
        <CredentialsForm
          initial={DEMO_PREFILL ? GUEST_LOGIN : undefined}
          submitLabel={t('login.submit')}
          isPending={mutation.isPending}
          error={mutation.error}
          onEdit={mutation.reset}
          onSubmit={(input) => mutation.mutate(input)}
        />
      </AuthCard>
    </AuthPage>
  );
}
