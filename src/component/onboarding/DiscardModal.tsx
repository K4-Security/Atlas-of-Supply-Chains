import { useTranslation } from 'react-i18next';

import { ConfirmModal } from '@/shared/ui/Modal/ConfirmModal';

export function DiscardModal({ open, onKeep, onDiscard }: { open: boolean; onKeep: () => void; onDiscard: () => void }) {
  const { t } = useTranslation('onboarding');
  return (
    <ConfirmModal open={open} onClose={onKeep} onConfirm={onDiscard} tone="danger" title={t('discard.title')} confirmLabel={t('discard.confirm')} cancelLabel={t('discard.keep')}>
      <p>{t('discard.body')}</p>
    </ConfirmModal>
  );
}
