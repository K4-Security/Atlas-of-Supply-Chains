import { RouteGuard } from '@/component/auth/RouteGuard';
import { AuthLayout } from '@/layout/AuthLayout';

export default function AuthGroupLayout({ children }: LayoutProps<'/'>) {
  return (
    <RouteGuard area="auth">
      <AuthLayout>{children}</AuthLayout>
    </RouteGuard>
  );
}
