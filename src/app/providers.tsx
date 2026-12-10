'use client';

import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nextProvider, initReactI18next } from 'react-i18next';

import { ApiError } from '@/shared/api/client';
import { createI18n } from '@/i18n/config';
import { syncUserStore } from '@/query/auth';
import { isTransient } from '@/shared/lib/errorCause';
import { OfflineBanner } from '@/shared/ui/OfflineBanner';
import { ToastViewport } from '@/shared/ui/Toast';

const statusOf = (error: unknown) => (error instanceof ApiError ? error.status : null);

const createQueryClient = () => {
  const client: QueryClient = new QueryClient({
    mutationCache: new MutationCache({
      onError: (error) => {
        const status = statusOf(error);
        if (status === 400 || status === 401 || status === 422) return;
        void client.invalidateQueries();
      },
    }),
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        networkMode: 'always',
        refetchOnReconnect: true,
        retry: (count, error) => count < 1 && isTransient(error),
      },
      mutations: { networkMode: 'always' },
    },
  });
  return client;
};

/** Sets up the client query cache, translation provider, and session synchronization. */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  const i18n = useMemo(() => createI18n(initReactI18next), []);
  useEffect(() => syncUserStore(queryClient), [queryClient]);

  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        {children}
        <OfflineBanner />
        <ToastViewport />
      </QueryClientProvider>
    </I18nextProvider>
  );
}
