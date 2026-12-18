'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, type ComponentProps } from 'react';
import { useTranslations } from 'next-intl';

import { ROUTES } from '@/shared/config';
import { DEMO_ADMIN_LOGIN, DEMO_PREFILL, GUEST_LOGIN } from '@/constants/demo';
import { useRouter } from '@/i18n/navigation';
import { useLoginMutation } from '@/query/auth';
import { ButtonLink } from '@/shared/ui/Button/ButtonLink';

import { AuthCard } from '../AuthCard';
import { AuthPage } from '../AuthPage';
import { CredentialsForm } from '../CredentialsForm';
import { SessionNotice } from './SessionNotice';

/** Signs in the visitor and resolves the allowed post-login destination. */
export function LoginForm() {
  const t = useTranslations('auth');
  const mutation = useLoginMutation();
  const router = useRouter();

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
        <PrefilledForm
          submitLabel={t('login.submit')}
          isPending={mutation.isPending}
          error={mutation.error}
          onEdit={mutation.reset}
          onSubmit={(input) =>
            mutation.mutate(input, { onSuccess: (session) => session.kind === 'admin' && router.replace(ROUTES.admin) })
          }
        />
      </AuthCard>
    </AuthPage>
  );
}

type FormProps = Omit<ComponentProps<typeof CredentialsForm>, 'initial'>;

function PrefilledForm(props: FormProps) {
  return (
    <Suspense fallback={<CredentialsForm {...props} initial={DEMO_PREFILL ? GUEST_LOGIN : undefined} />}>
      <DemoPrefill {...props} />
    </Suspense>
  );
}

// A sign-in sent from /admin starts with the demo operator account instead of the guest company.
function DemoPrefill(props: FormProps) {
  const next = useSearchParams().get('next') ?? '';
  const admin = next === ROUTES.admin || next.startsWith(`${ROUTES.admin}/`);
  const initial = !DEMO_PREFILL
    ? undefined
    : admin
      ? { email: DEMO_ADMIN_LOGIN.loginId, password: DEMO_ADMIN_LOGIN.password }
      : GUEST_LOGIN;
  return <CredentialsForm key={admin ? 'admin' : 'company'} {...props} initial={initial} />;
}
