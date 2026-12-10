import { create } from 'zustand';

import type { Me } from '@/schema/auth';

type UserState = {
  user: Me['user'] | null;
  signedOutByUser: boolean;
};

export const useUserStore = create<UserState>(() => ({
  user: null,
  signedOutByUser: false,
}));
