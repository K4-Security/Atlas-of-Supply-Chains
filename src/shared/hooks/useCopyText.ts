'use client';

import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { useToastStore } from '@/shared/ui/Toast';

// Keep copying available in browsers or contexts without Clipboard API access.
const fallbackCopy = (text: string) => {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  return ok;
};

/** Returns an async copy action that reports success and shows a toast for either outcome. */
export function useCopyText() {
  const { t } = useTranslation('common');
  const show = useToastStore((s) => s.show);

  return useCallback(
    async (text: string, successMessage?: string) => {
      let ok = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          ok = true;
        } else {
          ok = fallbackCopy(text);
        }
      } catch {
        ok = fallbackCopy(text);
      }
      show(ok ? (successMessage ?? t('toast.copied')) : t('toast.copyFailed'), ok ? 'success' : 'danger');
      return ok;
    },
    [show, t],
  );
}
