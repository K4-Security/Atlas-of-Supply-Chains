import { IntroAccount } from '@/component/auth/IntroAccount';
import { AuthLayout } from '@/layout/AuthLayout';
import { NotFoundView } from '@/layout/NotFoundView';

export default function NotFound() {
  return (
    <AuthLayout account={<IntroAccount />}>
      <NotFoundView />
    </AuthLayout>
  );
}
