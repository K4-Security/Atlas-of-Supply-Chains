'use client';

import { useEffect, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { CompanyDetailFields } from '@/component/company/CompanyDetailFields';
import { useBusinessNumberCheck } from '@/component/company/BusinessNumberCheck';
import { formatBusinessNumber } from '@/constants/company';
import { useCreateAccountMutation } from '@/query/auth';
import { ApiError } from '@/shared/api/client';
import {
  DEMO_COMPANY,
  DEMO_PREFILL,
  demoRegistration,
  followGuestId,
  isDemoGuestPassword,
  nextDemoGuestId,
} from '@/constants/demo';
import { useForm } from '@/shared/hooks/useForm';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { Spinner } from '@/shared/ui/Spinner';
import { TextField } from '@/shared/ui/TextField';
import { useToastStore } from '@/shared/ui/Toast';

import { EMPTY_SIGNUP, signupInputSchema, type Invite, type SignupInput } from '@/schema/auth';
import { AuthCard } from '../AuthCard';
import { clearSignupDraft, readSignupDraft, saveSignupDraft, type SignupDraft } from './signupDraft';
import { TermsAgreement } from './TermsAgreement';

const DONE_TOAST_MS = 6000;
// Every demo form starts from guest2, so this caps how many taken guest ids one submit walks past.
const GUEST_RETRIES = 50;

const initialValues = (draft: SignupDraft | null): SignupInput => {
  if (!DEMO_PREFILL) return { ...EMPTY_SIGNUP, ...draft?.values };
  const { email, password, businessNumber } = demoRegistration();
  const demo: SignupInput = {
    ...EMPTY_SIGNUP,
    ...DEMO_COMPANY,
    email,
    password,
    passwordConfirm: password,
    businessNumber: formatBusinessNumber(businessNumber),
  };
  // A draft keeps what the user typed; blanks left in it do not wipe the demo values.
  const typed = Object.fromEntries(Object.entries(draft?.values ?? {}).filter(([, v]) => v !== ''));
  const values = { ...demo, ...typed };
  // The draft leaves the password out, so match it to the restored guest id.
  const guestPassword = followGuestId(values.email, values.password);
  return { ...values, password: guestPassword, passwordConfirm: guestPassword };
};

type SignupFormProps = { invite?: Invite; notice?: ReactNode; footer?: ReactNode };

/**
 * Renders registration with an optional invite.
 *
 * @remarks
 * The client waits for hydration before reading the invite-scoped browser draft so server and initial client markup match.
 */
export function SignupForm(props: SignupFormProps) {
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const t = useTranslations('common');
  return hydrated ? (
    <SignupFormBody {...props} draft={readSignupDraft(props.invite?.code)} />
  ) : (
    <Spinner label={t('state.loading')} />
  );
}

const noop = () => () => {};

function SignupFormBody({ invite, notice, footer, draft }: SignupFormProps & { draft: SignupDraft | null }) {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const mutation = useCreateAccountMutation();
  const showToast = useToastStore((s) => s.show);
  const form = useForm(signupInputSchema, () => initialValues(draft), {
    onEdit: () => mutation.error && mutation.reset(),
    touchOnBlur: ['businessNumber'],
  });
  const business = useBusinessNumberCheck(form.values);

  useEffect(() => {
    saveSignupDraft(invite?.code, { values: form.values });
  }, [form.values, invite?.code]);

  const changeEmail = (email: string) => {
    const { password, passwordConfirm } = form.values;
    const next = followGuestId(email, password);
    // set() marks every field it gets as touched, so pass the passwords only when they change.
    form.set(
      password === passwordConfirm && next !== password ? { email, password: next, passwordConfirm: next } : { email },
    );
  };

  const blocked = !form.isValid;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (blocked || blocksSubmit(mutation.error) || mutation.isPending) return;
    if (!form.data) return;
    let input = form.data;
    for (let attempt = 0; ; attempt++) {
      try {
        const { connectedCompanyName } = await mutation.mutateAsync({ input, inviteCode: invite?.code });
        clearSignupDraft(invite?.code);
        showToast(
          connectedCompanyName ? t('invite.doneConnected', { company: connectedCompanyName }) : t('invite.done'),
          'success',
          DONE_TOAST_MS,
        );
        return;
      } catch (error) {
        // The form displays the mutation error. A taken demo guest id moves to the next number and is sent again.
        const next =
          DEMO_PREFILL && error instanceof ApiError && error.code === 'EMAIL_TAKEN'
            ? nextDemoGuestId(input.email)
            : null;
        if (!next || attempt >= GUEST_RETRIES) return;
        const password = isDemoGuestPassword(input.email, input.password) ? next : input.password;
        input = { ...input, email: next, password, passwordConfirm: password };
        form.set({ email: next, password, passwordConfirm: password });
      }
    }
  };

  return (
    <>
      <AuthCard title={t('steps.title')} description={<p>{t('steps.hint')}</p>} notice={notice} footer={footer}>
        <form className="u-stack" onSubmit={handleSubmit} noValidate>
          <fieldset
            className="u-fieldset u-stack"
            disabled={mutation.isPending}
            aria-busy={mutation.isPending || undefined}
          >
            <div className="u-sections">
              <section className="u-stack" aria-labelledby="signup-account">
                <h3 id="signup-account" className="u-heading">
                  {t('steps.login')}
                </h3>
                <TextField
                  label={t('field.email')}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  hint={t('invite.emailHint')}
                  required
                  {...form.field('email')}
                  onChange={(e) => changeEmail(e.target.value)}
                  onBlur={() => form.touch('email', ...(form.values.password ? (['password'] as const) : []))}
                />
                <TextField
                  label={t('field.password')}
                  type="password"
                  autoComplete="new-password"
                  placeholder={t('invite.passwordPlaceholder')}
                  hint={t('invite.passwordHint')}
                  required
                  {...form.field('password')}
                />
                <TextField
                  label={t('field.passwordConfirm')}
                  type="password"
                  autoComplete="new-password"
                  placeholder={t('invite.passwordConfirmPlaceholder')}
                  required
                  {...form.field('passwordConfirm')}
                />
              </section>
              <section className="u-stack" aria-labelledby="signup-company">
                <h3 id="signup-company" className="u-heading">
                  {t('steps.company')}
                </h3>
                <CompanyDetailFields
                  country={form.values.country}
                  field={form.field}
                  business={business}
                  onCountry={(country) => form.set({ country })}
                />
              </section>
              <TermsAgreement
                value={{ service: form.values.agreeService, privacy: form.values.agreePrivacy }}
                error={form.error('agreeService') ?? form.error('agreePrivacy')}
                onChange={(v) => form.set({ agreeService: v.service, agreePrivacy: v.privacy })}
              />
            </div>

            <ErrorAlert error={mutation.error} ns="auth" />
            <Button
              type="submit"
              size="large"
              fullWidth
              disabled={blocksSubmit(mutation.error) || mutation.isPending}
              disabledReason={blocked ? tCommon('action.finishRequired') : null}
            >
              {mutation.isPending ? tCommon('state.submitting') : t('steps.submit')}
            </Button>
          </fieldset>
        </form>
      </AuthCard>
    </>
  );
}
