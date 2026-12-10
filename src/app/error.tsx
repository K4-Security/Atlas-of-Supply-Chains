'use client';

import { CrashView } from '@/layout/CrashView';

export default function LocaleError({ error, retry }: { error: unknown; retry: () => void }) {
  return <CrashView error={error} retry={retry} />;
}
