import type { Metadata } from 'next';

import { fixedT } from '@/i18n/config';
import { Signup } from '@/component/auth/InviteSignup';

export const metadata: Metadata = { title: fixedT('auth')('login.signup') };

export default function SignupPage() {
  return <Signup />;
}
