import { IntroAccount } from '@/component/auth/IntroAccount';
import { IntroPage } from '@/component/intro/IntroPage';
import { AuthLayout } from '@/layout/AuthLayout';
import { PartnerFooter } from '@/layout/PartnerFooter';

export default function IntroIndexPage() {
  return (
    <AuthLayout account={<IntroAccount />} footer={<PartnerFooter />}>
      <IntroPage />
    </AuthLayout>
  );
}
