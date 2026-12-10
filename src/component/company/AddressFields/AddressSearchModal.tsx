'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { loadKakaoPostcode, type PostcodeResult } from '@/shared/lib/kakaoPostcode';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Modal } from '@/shared/ui/Modal';
import { Spinner } from '@/shared/ui/Spinner';

import styles from './AddressFields.module.css';

type AddressSearchModalProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (address: string) => void;
};

export function AddressSearchModal({ open, onClose, onSelect }: AddressSearchModalProps) {
  const { t } = useTranslation(['company', 'common']);
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const retry = () => {
    setStatus('loading');
    setAttempt((n) => n + 1);
  };

  const handleComplete = useEffectEvent((data: PostcodeResult) => {
    const road = data.roadAddress || data.address;
    onSelect(data.buildingName ? `${road} (${data.buildingName})` : road);
    onClose();
  });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    loadKakaoPostcode()
      .then((Postcode) => {
        const container = containerRef.current;
        if (cancelled || !container) return;
        container.replaceChildren();
        new Postcode({ oncomplete: handleComplete, width: '100%', height: '100%' }).embed(container);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [open, attempt]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('registration.address.searchTitle')}
      closeLabel={t('action.close', { ns: 'common' })}
    >
      {status === 'error' && (
        <div className="u-stack-sm">
          <Alert tone="danger">{t('registration.address.searchError')}</Alert>
          <Button variant="secondary" className="u-self-start" onClick={retry}>
            {t('action.retry', { ns: 'common' })}
          </Button>
        </div>
      )}
      {status === 'loading' && <Spinner label={t('state.loading', { ns: 'common' })} />}
      <div ref={containerRef} className={styles.postcode} hidden={status !== 'ready'} />
    </Modal>
  );
}
