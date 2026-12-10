import type { ReactNode } from 'react';

export type TableColumn<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  priority?: 'high' | 'low';
  actions?: boolean;
  truncate?: boolean;
};
