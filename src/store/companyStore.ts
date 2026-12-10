import { create } from 'zustand';

type CompanyDetailState = {
  companyId: string | null;
  dataRequest: boolean;
  show: (companyId: string, options?: { dataRequest?: boolean }) => void;
  close: () => void;
};

const CLOSED = { companyId: null, dataRequest: true } as const;

export const useCompanyDetailStore = create<CompanyDetailState>((set) => ({
  ...CLOSED,
  show: (companyId, options) => set({ companyId, dataRequest: options?.dataRequest ?? true }),
  close: () => set(CLOSED),
}));
