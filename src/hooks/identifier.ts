'use client';

import { useMeQuery } from '@/query/auth';

export function useIdentifierVerified() {
  const { data: me } = useMeQuery();
  return me?.company?.identifierStatus === 'VERIFIED';
}

export function useIdentityValid() {
  const { data: me } = useMeQuery();
  return me?.company?.validity === 'VALID';
}
