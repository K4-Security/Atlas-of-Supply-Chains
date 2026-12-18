import {
  cancelRegistration,
  getCompanyDetail,
  getMyCompany,
  sendIdentifierNotice,
  setDisclosure,
  updateMyCompany,
  validateBusinessNumber,
  checkVatNumber,
  searchCompanies,
  searchCompaniesPage,
  searchRequestPartners,
  getRequestPartnerFacets,
  type CompanySearchParams,
  type RequestPartnerSearch,
  getInviteLink,
} from '@/api/company';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { meQueryKey, setSessionUser } from '@/query/auth';

export const myCompanyQueryKey = ['myCompany'] as const;
export const companyDetailQueryKey = ['companyDetail'] as const;
export const companySearchQueryKey = ['companySearch'] as const;

export const useMyCompanyQuery = () => useQuery({ queryKey: myCompanyQueryKey, queryFn: getMyCompany });
/** Loads details by company ID. Passing null disables the query. */
export const useCompanyDetailQuery = (id: string | null) =>
  useQuery({
    queryKey: [...companyDetailQueryKey, id],
    queryFn: () => getCompanyDetail(id ?? ''),
    enabled: Boolean(id),
  });

export const useSendIdentifierNoticeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendIdentifierNotice,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: companyDetailQueryKey }),
  });
};

export const useValidateBusinessNumberMutation = () => useMutation({ mutationFn: validateBusinessNumber });
export const useCheckVatNumberMutation = () => useMutation({ mutationFn: checkVatNumber });

export const useUpdateMyCompanyMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateMyCompany,
    onSuccess: (company) => {
      queryClient.setQueryData(myCompanyQueryKey, company);
      void queryClient.invalidateQueries({ queryKey: meQueryKey });
    },
  });
};

export const useSetDisclosureMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setDisclosure,
    onSuccess: (company) => {
      queryClient.setQueryData(myCompanyQueryKey, company);
      void queryClient.invalidateQueries({ queryKey: meQueryKey });
    },
  });
};

/** Withdraws the active company registration and clears the cached session after success. */
export const useCancelRegistrationMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: cancelRegistration, onSuccess: () => setSessionUser(queryClient, null) });
};

export const useCompanySearchQuery = (params: CompanySearchParams, enabled = true) =>
  useQuery({
    queryKey: [...companySearchQueryKey, params],
    queryFn: () => searchCompanies(params),
    placeholderData: keepPreviousData,
    enabled,
  });

/** Reads a paginated company list keyed by the serialized filters. Disable the query before search starts. */
export const useCompanySearchPageQuery = (query: string, enabled = true) =>
  useQuery({
    queryKey: [...companySearchQueryKey, 'page', query],
    queryFn: () => searchCompaniesPage(query),
    placeholderData: keepPreviousData,
    enabled,
  });

/** Pages through partners that can receive a data request. New conditions start at the first page and cancel the old request. */
export const useRequestPartnersQuery = (search: RequestPartnerSearch, enabled: boolean) =>
  useInfiniteQuery({
    queryKey: [...companySearchQueryKey, 'requestPartners', search],
    queryFn: ({ pageParam }) => searchRequestPartners(search, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.pageSize < last.total ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useRequestPartnerFacetsQuery = () =>
  useQuery({ queryKey: [...companySearchQueryKey, 'requestPartnerFacets'], queryFn: () => getRequestPartnerFacets() });

export const inviteLinkQueryKey = ['inviteLink'] as const;

/** Loads the current invite link on demand and treats it as fresh until explicitly invalidated. */
export const useInviteLinkQuery = (enabled: boolean) =>
  useQuery({ queryKey: inviteLinkQueryKey, queryFn: getInviteLink, enabled, staleTime: Infinity });
