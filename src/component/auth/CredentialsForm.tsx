'use client';

import type { FormEvent } from 'react';
import { useTranslations } from 'next-intl';

import { useForm } from '@/shared/hooks/useForm';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { Button } from '@/shared/ui/Button';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { TextField } from '@/shared/ui/TextField';

import { loginInputSchema, type LoginInput } from '@/schema/auth';

type CredentialsFormProps = {
  initial?: LoginInput;
  submitLabel: string;
  isPending: boolean;
  error: unknown;
  onEdit: () => void;
  onSubmit: (input: LoginInput) => void;
};

export function CredentialsForm({
  initial = { email: '', password: '' },
  submitLabel,
  isPending,
  error,
  onEdit,
  onSubmit,
}: CredentialsFormProps) {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const form = useForm(loginInputSchema, initial, { onEdit: () => error && onEdit() });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.data && !isPending && !blocksSubmit(error)) onSubmit(form.data);
  };

  return (
    <form className="u-stack" onSubmit={handleSubmit} noValidate>
      <fieldset className="u-fieldset u-stack" disabled={isPending} aria-busy={isPending || undefined}>
        <TextField
          label={t('field.email')}
          type="email"
          autoComplete="username"
          inputMode="email"
          placeholder="name@company.com"
          required
          {...form.field('email')}
        />
        <TextField
          label={t('field.password')}
          type="password"
          autoComplete="current-password"
          required
          {...form.field('password')}
        />
        <ErrorAlert error={error} ns="auth" />
        <Button
          type="submit"
          size="large"
          fullWidth
          disabled={isPending || blocksSubmit(error)}
          disabledReason={form.isValid ? null : tCommon('action.finishRequired')}
        >
          {isPending ? tCommon('state.submitting') : submitLabel}
        </Button>
      </fieldset>
    </form>
  );
}
