import { create } from 'zustand';

type SidebarState = {
  collapsed: boolean;
  compactOpen: boolean;
  drawerOpen: boolean;
  toggleCollapsed: () => void;
  setCompactOpen: (open: boolean) => void;
  setDrawerOpen: (open: boolean) => void;
  closeTransient: () => void;
};

export const useSidebarStore = create<SidebarState>((set) => ({
  collapsed: false,
  compactOpen: false,
  drawerOpen: false,
  toggleCollapsed: () => set((s) => ({ collapsed: !s.collapsed })),
  setCompactOpen: (compactOpen) => set({ compactOpen }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  closeTransient: () => set({ compactOpen: false, drawerOpen: false }),
}));
