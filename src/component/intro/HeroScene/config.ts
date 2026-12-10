// Chain IDs key labels in intro.json; accents select --color-intro-chain-<accent> tokens.

/** How many companies a chain shows at each upstream tier; Tier 1 is always a single node, and `tier3: 0` drops Tier 3. */
export type HeroShape = { tier3: 0 | 1 | 2 | 3; tier2: 1 | 2 | 3 };

/** One supply chain panel around the hub. `id` keys its copy; `accent` picks its color token. */
export type HeroChain = { id: string; accent: 'a' | 'b' | 'c' | 'd'; shape: HeroShape };

/** Clockwise from the top left; odd positions sit left of the hub, even ones right. */
export const HERO_CHAINS: readonly HeroChain[] = [
  { id: 'a', accent: 'a', shape: { tier3: 3, tier2: 2 } },
  { id: 'b', accent: 'b', shape: { tier3: 0, tier2: 2 } },
  { id: 'c', accent: 'c', shape: { tier3: 3, tier2: 3 } },
  { id: 'd', accent: 'd', shape: { tier3: 2, tier2: 1 } },
];

/** The tiers a shape shows, farthest from the hub first; their copy in `intro.json` follows this order. */
export const heroTiers = ({ tier3 }: HeroShape) => (tier3 > 0 ? [3, 2, 1] : [2, 1]);

type Point = { x: number; y: number };

/** Every panel draws in the same box, so all four stay the same size whatever their shape. */
export const HERO_VIEWBOX = '0 0 226 100';

const COLUMN = { tier3: 10, tier2: 100, tier1: 196 };
const MID = 50;

/** `count` points stacked around the middle of a column, at most `gap` apart and kept inside the box. */
const column = (x: number, count: number, gap: number, span: number): Point[] => {
  const step = count > 1 ? Math.min(gap, span / (count - 1)) : 0;
  return Array.from({ length: count }, (_, k) => ({ x, y: MID + (k - (count - 1) / 2) * step }));
};

const curve = (a: Point, b: Point) => {
  const bend = (b.x - a.x) * 0.55;
  return `M${a.x} ${a.y}C${a.x + bend} ${a.y} ${b.x - bend} ${b.y} ${b.x} ${b.y}`;
};

/** Builds the graph for a chain shape. When Tier 3 is present, each Tier 2 node has a supplier. */
export function heroNetwork({ tier3: n3, tier2: n2 }: HeroShape) {
  const tier3 = column(COLUMN.tier3, n3, 38, 76);
  const tier2 = column(COLUMN.tier2, n2, 42, 72);
  const tier1: Point = { x: COLUMN.tier1, y: MID };

  const pairs = new Set<string>();
  tier3.forEach((_, k) => {
    const f = n3 > 1 ? (k * (n2 - 1)) / (n3 - 1) : (n2 - 1) / 2;
    pairs.add(`${k}:${Math.floor(f)}`);
    pairs.add(`${k}:${Math.ceil(f)}`);
  });
  tier2.forEach((_, j) => {
    if (n3 > 0 && ![...pairs].some((pair) => pair.endsWith(`:${j}`))) {
      pairs.add(`${Math.round(n2 > 1 ? (j * (n3 - 1)) / (n2 - 1) : (n3 - 1) / 2)}:${j}`);
    }
  });

  const links = [
    ...[...pairs].map((pair) => {
      const [from, to] = pair.split(':').map(Number);
      return curve(tier3[from], tier2[to]);
    }),
    ...tier2.map((p) => curve(p, tier1)),
  ];

  return { tier3, tier2, tier1, links };
}
