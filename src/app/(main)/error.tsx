'use client';

import { CrashView } from '@/layout/CrashView';

export default function MainError({ error, retry }: { error: unknown; retry: () => void }) {
  return <CrashView error={error} retry={retry} />;
}
