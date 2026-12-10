import { create } from 'zustand';

import { useUserStore } from '@/store/authStore';
import type { ChatStatus } from '@/schema/chat';

type ChatState = {
  open: boolean;
  /** Company whose conversation is shown; null shows the conversation list. The room is found by company pair. */
  companyId: string | null;
  /** The conversation opened last, highlighted as the active row when the list is shown again. */
  lastCompanyId: string | null;
  /** Which rooms the list shows; ACTIVE unless the user opened the closed conversations. */
  listStatus: ChatStatus;
  showList: (status?: ChatStatus) => void;
  showCompany: (companyId: string) => void;
  toggle: () => void;
  close: () => void;
};

const CLOSED = { open: false, companyId: null, lastCompanyId: null, listStatus: 'ACTIVE' } as const;

/** Preserves the open chat and selected conversation across page navigation. */
export const useChatStore = create<ChatState>((set) => ({
  ...CLOSED,
  showList: (status) => set((s) => ({ open: true, companyId: null, listStatus: status ?? s.listStatus })),
  showCompany: (companyId) => set({ open: true, companyId, lastCompanyId: companyId }),
  toggle: () => set((s) => (s.open ? { open: false } : { open: true, companyId: null, listStatus: 'ACTIVE' })),
  close: () => set({ open: false }),
}));

// Another account must not inherit an open conversation after sign-out or a new sign-in.
useUserStore.subscribe((state, prev) => {
  if (state.user?.id !== prev.user?.id) useChatStore.setState(CLOSED);
});
