import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { LoginForm } from '@/component/auth/LoginForm';

export const metadata: Metadata = { title: fixedT('auth')('login.title') };

export default function LoginPage() {
  return <LoginForm />;
}
