import type { AdminSearchCriteria, AdminSearchResult } from '@/schema/admin';
import { searchFold, searchTerm } from '@/shared/lib/searchText';

type SearchCompany = { id: string; name: string; country?: string | null };
type SearchLink = { supplierId: string; customerId: string; status: string };

export function searchAdminCompanies(
  companies: Iterable<SearchCompany>,
  links: Iterable<SearchLink>,
  criteria: AdminSearchCriteria,
): AdminSearchResult {
  const name = searchTerm(criteria.name);
  const countries = new Set(criteria.countries);
  const approved = [...links].filter((link) => link.status === 'CONNECTED' && link.supplierId !== link.customerId);
  const connected = new Set<string>();
  if (criteria.connectionStatus) {
    for (const { supplierId, customerId } of approved) {
      connected.add(supplierId);
      connected.add(customerId);
    }
  }

  const eligible = new Set<string>();
  const matched = new Set<string>();
  for (const company of companies) {
    if (countries.size && !countries.has(company.country ?? '')) continue;
    if (criteria.connectionStatus && connected.has(company.id) !== (criteria.connectionStatus === 'CONNECTED'))
      continue;
    eligible.add(company.id);
    if (!name || searchFold(company.name).includes(name)) matched.add(company.id);
  }

  const partners = new Set<string>();
  if (name) {
    for (const { supplierId, customerId } of approved) {
      if (matched.has(supplierId) && eligible.has(customerId) && !matched.has(customerId)) partners.add(customerId);
      if (matched.has(customerId) && eligible.has(supplierId) && !matched.has(supplierId)) partners.add(supplierId);
    }
  }
  return { matchedIds: [...matched], partnerIds: [...partners] };
}
