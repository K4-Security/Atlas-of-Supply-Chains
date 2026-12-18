'use client';

import { useState, type ComponentProps } from 'react';
import { useTranslations } from 'next-intl';

import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';

import { COMPANY_MAX, ROAD_ADDRESS_COUNTRY } from '@/constants/company';
import styles from './AddressFields.module.css';
import { AddressSearchModal } from './AddressSearchModal';

type FieldProps = Omit<ComponentProps<typeof TextField>, 'label'>;

type AddressFieldsProps = {
  country: string;
  address: FieldProps;
  addressDetail: FieldProps;
  onAddress: (address: string) => void;
};

export function AddressFields({ country, address, addressDetail, onAddress }: AddressFieldsProps) {
  const t = useTranslations('company');
  const [searching, setSearching] = useState(false);
  const roadAddress = country === ROAD_ADDRESS_COUNTRY;

  return (
    <>
      <div className="u-span-all">
        <div className={styles.addressRow}>
          <TextField
            label={t('registration.field.addressOptional')}
            autoComplete={roadAddress ? 'off' : 'street-address'}
            readOnly={roadAddress}
            maxLength={COMPANY_MAX.address}
            placeholder={roadAddress ? t('registration.address.searchPlaceholder') : undefined}
            hint={roadAddress ? t('registration.address.roadHint') : undefined}
            onClick={roadAddress ? () => setSearching(true) : undefined}
            {...address}
          />
          {roadAddress && (
            <Button variant="secondary" className={styles.addressButton} onClick={() => setSearching(true)}>
              {t('registration.address.search')}
            </Button>
          )}
        </div>
      </div>
      <div className="u-span-all">
        <TextField
          label={t('registration.field.addressDetailOptional')}
          autoComplete="address-line2"
          maxLength={COMPANY_MAX.addressDetail}
          {...addressDetail}
        />
      </div>
      <AddressSearchModal open={searching} onClose={() => setSearching(false)} onSelect={onAddress} />
    </>
  );
}
