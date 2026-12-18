import { useState } from 'react';
import { useTranslations } from 'next-intl';

import { useClearDataItemMutation, useSubmitDataItemMutation } from '@/query/onboarding';
import { Button } from '@/shared/ui/Button';
import { blocksSubmit } from '@/shared/lib/errorCause';
import { ErrorAlert } from '@/shared/ui/ErrorAlert';
import { Modal } from '@/shared/ui/Modal';
import { TextField } from '@/shared/ui/TextField';
import { useToastStore } from '@/shared/ui/Toast';

import { isHttpsLink, LINK_MAX } from '@/constants/onboarding';
import type { DataItem } from '@/schema/onboarding';
import { DataItemLabel, DataValueCell, GuideLink } from '../DataCells';

export function SubmitItemModal({
  requestId,
  item,
  onClose,
}: {
  requestId: string;
  item: DataItem | null;
  onClose: () => void;
}) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const submit = useSubmitDataItemMutation();
  const clear = useClearDataItemMutation();
  const showToast = useToastStore((s) => s.show);
  const [value, setValue] = useState<string | null>(null);
  const currentValue = value ?? item?.value ?? '';
  const busy = submit.isPending || clear.isPending;
  const linkOk = isHttpsLink(currentValue);
  const linkInvalid = currentValue.trim() !== '' && !linkOk;

  const close = () => {
    setValue(null);
    submit.reset();
    clear.reset();
    onClose();
  };
  const send = () => {
    if (!item || busy || !linkOk || blocksSubmit(submit.error)) return;
    submit.mutate(
      { requestId, itemId: item.id, method: 'LINK', value: currentValue.trim() },
      {
        onSuccess: () => {
          showToast(t('submission.saved'));
          close();
        },
      },
    );
  };

  return (
    <Modal
      open={Boolean(item)}
      busy={busy}
      onClose={close}
      title={
        item
          ? t('submission.formTitleItem', { item: item.sampleCode ? t(`sampleItem.${item.sampleCode}`) : item.name })
          : ''
      }
      closeLabel={tCommon('action.close')}
      footer={
        <>
          {item && !item.required && item.value && (
            <Button
              variant="tertiary"
              className="u-danger"
              disabled={busy}
              onClick={() =>
                clear.mutate(
                  { requestId, itemId: item.id },
                  {
                    onSuccess: () => {
                      showToast(t('submission.cleared'));
                      close();
                    },
                  },
                )
              }
            >
              {t('submission.clear')}
            </Button>
          )}
          <Button variant="tertiary" onClick={close} disabled={busy}>
            {tCommon('action.cancel')}
          </Button>
          <Button
            disabled={busy || blocksSubmit(submit.error)}
            disabledReason={
              linkOk ? null : linkInvalid ? tCommon('action.checkFields') : tCommon('action.finishRequired')
            }
            onClick={send}
          >
            {busy ? tCommon('state.submitting') : t('submission.save')}
          </Button>
        </>
      }
    >
      {item && (
        <div className="u-stack">
          <p className="u-small u-muted">
            <DataItemLabel item={item} />
          </p>
          <GuideLink url={item.guideUrl} full />
          {item.value && (
            <div className="u-box u-stack-xs">
              <span className="u-small u-muted">{t('submission.current')}</span>
              <DataValueCell item={item} full />
            </div>
          )}
          <TextField
            label={t('submission.link')}
            type="url"
            maxLength={LINK_MAX}
            placeholder={t('submission.linkPlaceholder')}
            hint={t('submission.linkHint')}
            required
            requiredLabel={tCommon('validation.requiredMark')}
            value={currentValue}
            error={linkInvalid ? t('submission.linkError') : undefined}
            onChange={(e) => {
              setValue(e.target.value);
              submit.reset();
            }}
          />
          <ErrorAlert error={submit.error ?? clear.error} ns="onboarding" />
        </div>
      )}
    </Modal>
  );
}
