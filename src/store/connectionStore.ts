import { create } from 'zustand';

type ConnectionReviewState = {
  connectionId: string | null;
  show: (connectionId: string) => void;
  close: () => void;
};

export const useConnectionReviewStore = create<ConnectionReviewState>((set) => ({
  connectionId: null,
  show: (connectionId) => set({ connectionId }),
  close: () => set({ connectionId: null }),
}));
