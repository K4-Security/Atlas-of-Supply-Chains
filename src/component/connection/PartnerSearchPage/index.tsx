'use client';

import { CompanySearchPage } from '@/component/company/CompanySearchPage';

import { ConnectionRequestModal } from '../ConnectionRequestModal';
import { DisconnectButton } from '../DisconnectButton';

export function PartnerSearchPage() {
  return (
    <CompanySearchPage
      renderRequestModal={(company, onClose) => <ConnectionRequestModal company={company} onClose={onClose} />}
      renderDisconnect={(connectionId, companyName) => (
        <DisconnectButton connectionId={connectionId} companyName={companyName} size="small" />
      )}
    />
  );
}
