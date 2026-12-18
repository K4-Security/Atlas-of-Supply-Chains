import { create } from 'zustand';

type OpenOptions = {
  partnerId?: string | null;
  fromId?: string | null;
  onSent?: (requestId: string) => void;
  onClose?: () => void;
};

type DataRequestModalState = {
  open: boolean;
  session: number;
  options: OpenOptions;
  show: (options?: OpenOptions) => void;
  close: () => void;
  dismiss: () => void;
};

const CLOSED = { open: false, options: {} } as const;

export const useDataRequestModalStore = create<DataRequestModalState>((set, get) => ({
  ...CLOSED,
  session: 0,
  show: (options = {}) => set((s) => ({ open: true, session: s.session + 1, options })),
  close: () => {
    const { onClose } = get().options;
    set(CLOSED);
    onClose?.();
  },
  dismiss: () => set(CLOSED),
}));
