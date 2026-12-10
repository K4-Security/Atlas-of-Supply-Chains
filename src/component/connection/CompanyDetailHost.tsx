'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import { CompanyDetailModal } from '@/component/company/CompanyDetailModal';
import { useCompanyDetailStore } from '@/store/companyStore';
import type { SearchCompany } from '@/schema/company';

import { ConnectionRequestModal } from './ConnectionRequestModal';
import { DisconnectButton } from './DisconnectButton';

/** Company detail opened from outside the search page (the chat header), with the connection actions plugged in. */
export function CompanyDetailHost() {
  const { companyId, dataRequest, close } = useCompanyDetailStore();
  const [requesting, setRequesting] = useState<SearchCompany | null>(null);
  const pathname = usePathname();
  useEffect(() => () => close(), [pathname, close]);
  return (
    <>
      <CompanyDetailModal
        companyId={companyId}
        onClose={close}
        dataRequest={dataRequest}
        onRequest={setRequesting}
        renderDisconnect={(connectionId, companyName) => <DisconnectButton connectionId={connectionId} companyName={companyName} />}
      />
      <ConnectionRequestModal company={requesting} onClose={() => setRequesting(null)} />
    </>
  );
}
