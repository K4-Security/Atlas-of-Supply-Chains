import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';
import { Signup } from '@/component/auth/InviteSignup';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth');
  return { title: t('login.signup') };
}

export default function SignupPage() {
  return <Signup />;
}
