'use client';

import { useFormatDate } from '@/shared/hooks/useFormatDate';
import { useRelativeTime } from '@/shared/hooks/useRelativeTime';

export function RelativeDateTime({ value, className }: { value: string; className?: string }) {
  const formatDate = useFormatDate();
  const relative = useRelativeTime();
  const exact = formatDate(value, true);
  const text = relative(value);
  return (
    <time className={className} dateTime={value} title={exact} aria-label={text + ' · ' + exact}>
      {text}
    </time>
  );
}
