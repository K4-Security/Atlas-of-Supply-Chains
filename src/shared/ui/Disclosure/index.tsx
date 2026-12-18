'use client';

import { createContext, useContext, type ComponentPropsWithoutRef, type HTMLAttributes, type ReactNode } from 'react';

import { useDisclosure } from '@/shared/hooks/useDisclosure';

import { Button } from '../Button';

type DisclosureState = ReturnType<typeof useDisclosure>;

const DisclosureContext = createContext<DisclosureState | null>(null);

function useDisclosureContext() {
  const disclosure = useContext(DisclosureContext);
  if (!disclosure) throw new Error('DisclosureTrigger and DisclosurePanel must be inside a Disclosure.');
  return disclosure;
}

export function Disclosure({ className, children }: { className?: string; children: ReactNode }) {
  const disclosure = useDisclosure();

  return (
    <DisclosureContext value={disclosure}>
      <div className={className} {...disclosure.wrapProps}>
        {children}
      </div>
    </DisclosureContext>
  );
}

type DisclosureTriggerProps = Omit<
  ComponentPropsWithoutRef<'button'>,
  'aria-controls' | 'aria-expanded' | 'onClick' | 'type'
>;

export function DisclosureTrigger(props: DisclosureTriggerProps) {
  const { buttonProps } = useDisclosureContext();
  return <Button variant="unstyled" {...props} {...buttonProps} />;
}

type DisclosurePanelProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'hidden' | 'id'> & {
  as?: 'div' | 'ul';
  children: (state: Pick<DisclosureState, 'open' | 'close'>) => ReactNode;
};

export function DisclosurePanel({ as: Panel = 'div', children, ...props }: DisclosurePanelProps) {
  const { open, close, panelProps } = useDisclosureContext();
  return (
    <Panel {...props} {...panelProps}>
      {children({ open, close })}
    </Panel>
  );
}
