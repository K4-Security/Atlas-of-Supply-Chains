import { AccountMenu } from '@/component/auth/AccountMenu';
import { RouteGuard } from '@/component/auth/RouteGuard';
import { IdentifierBanner } from '@/component/identifier/IdentifierBanner';
import { GettingStarted } from '@/component/guide/GettingStarted';
import { ChatDock } from '@/component/chat/ChatDock';
import { ChatLauncher } from '@/component/chat/ChatLauncher';
import { CompanyDetailHost } from '@/component/connection/CompanyDetailHost';
import { ConnectionReviewHost } from '@/component/connection/ConnectionReviewModal';
// Help drawer is off for now; restore this import and <HelpDrawer /> below to turn it on.
// import { HelpDrawer } from '@/component/help/HelpDrawer';
import { NotificationMenu } from '@/component/notification/NotificationMenu';
import { DataRequestModalHost } from '@/component/onboarding/DataRequestPage';
import { AppShell } from '@/layout/AppShell';

export default function MainGroupLayout({ children }: LayoutProps<'/'>) {
  return (
    <RouteGuard area="main">
      <AppShell
        account={<AccountMenu />}
        notifications={
          <>
            <GettingStarted />
            <NotificationMenu />
          </>
        }
        banner={<IdentifierBanner />}
      >
        {children}
        <DataRequestModalHost />
        <ConnectionReviewHost />
        <ChatDock />
        <ChatLauncher />
        <CompanyDetailHost />
        {/* <HelpDrawer /> */}
      </AppShell>
    </RouteGuard>
  );
}
