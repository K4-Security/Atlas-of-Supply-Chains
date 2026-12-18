'use client';

import { Cell, Pie, PieChart } from 'recharts';

import type { SupplyOverview } from '@/constants/dashboard';

type StatusDonutProps = {
  data: { status: SupplyOverview; value: number }[];
  colors: Record<SupplyOverview, string>;
};

export function StatusDonut({ data, colors }: StatusDonutProps) {
  return (
    <PieChart width={144} height={144} accessibilityLayer={false}>
      <Pie
        rootTabIndex={-1}
        data={data}
        dataKey="value"
        nameKey="status"
        innerRadius={44}
        outerRadius={68}
        paddingAngle={data.length > 1 ? 2 : 0}
        stroke="none"
        isAnimationActive={false}
      >
        {data.map((d) => (
          <Cell
            key={d.status}
            fill={colors[d.status]}
            stroke={d.status === 'REQUESTED' ? 'var(--color-pending-outline)' : undefined}
          />
        ))}
      </Pie>
    </PieChart>
  );
}
