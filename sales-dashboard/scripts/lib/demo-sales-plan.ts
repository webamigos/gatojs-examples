import { daysOf } from "@/features/charts/periods";
import { dayToDateColumn } from "@/shared/lib/timezone";

export interface DemoSale {
  branch: string;
  product: string;
  soldOn: string;
  total: string;
}

export interface DemoSalesOptions {
  firstDay: string;
  from: string;
  to: string;
}

interface DemoBranch {
  name: string;
  ordersPerDay: number;
  growthPerMonth: number;
}

interface DemoProduct {
  name: string;
  priceCents: number;
  share: number;
}

export const FALLING_BRANCH = "Station Road";

const BRANCHES: readonly DemoBranch[] = [
  { name: "Harbour", ordersPerDay: 7, growthPerMonth: 1.015 },
  { name: "Market Square", ordersPerDay: 9, growthPerMonth: 1.005 },
  { name: "Old Mill", ordersPerDay: 4, growthPerMonth: 1.03 },
  { name: "Riverside", ordersPerDay: 5, growthPerMonth: 1 },
  { name: FALLING_BRANCH, ordersPerDay: 10, growthPerMonth: 0.85 },
];

export const DEMO_BRANCHES: readonly string[] = BRANCHES.map(
  ({ name }) => name,
);

const PRODUCTS: readonly DemoProduct[] = [
  { name: "Oak dining table", priceCents: 64_900, share: 5 },
  { name: "Linen sofa", priceCents: 129_000, share: 3 },
  { name: "Wool rug", priceCents: 24_900, share: 12 },
  { name: "Reading chair", priceCents: 38_900, share: 8 },
  { name: "Floor lamp", priceCents: 11_900, share: 18 },
  { name: "Cotton bedding set", priceCents: 8_900, share: 22 },
  { name: "Dinner set, 12 pieces", priceCents: 7_450, share: 20 },
  { name: "Wall mirror", priceCents: 9_990, share: 12 },
];

const SEASON_BY_MONTH = [
  0.9, 0.85, 0.95, 1, 1, 0.9, 0.85, 0.85, 0.95, 1.05, 1.2, 1.35,
];
const TRAFFIC_BY_WEEKDAY = [0.45, 0.8, 0.85, 0.9, 1, 1.25, 1.6];

const DAYS_IN_MONTH = 30.44;
const DAY_MS = 24 * 60 * 60 * 1000;
const LOWEST_PRICE_FACTOR = 0.9;
const PRICE_FACTOR_RANGE = 0.35;
const LOWEST_TRAFFIC_FACTOR = 0.7;
const TRAFFIC_FACTOR_RANGE = 0.6;

function seedOf(text: string): number {
  let hash = 0x811c9dc5;
  for (const character of text) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193);
  }
  return hash >>> 0;
}

function numberGenerator(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

function chooseProduct(random: () => number): DemoProduct {
  const shares = PRODUCTS.reduce((sum, { share }) => sum + share, 0);
  let left = random() * shares;
  return (
    PRODUCTS.find(({ share }) => {
      left -= share;
      return left < 0;
    }) ?? PRODUCTS[0]
  );
}

function salesOfDay(
  { name, ordersPerDay, growthPerMonth }: DemoBranch,
  soldOn: string,
  firstDay: string,
): DemoSale[] {
  // WHY: a generator for each branch and day, so a later start adds the missing days and does
  // not change the sales that are already there.
  const random = numberGenerator(seedOf(`${name} ${soldOn}`));
  const date = dayToDateColumn(soldOn);
  const months =
    (date.getTime() - dayToDateColumn(firstDay).getTime()) /
    DAY_MS /
    DAYS_IN_MONTH;
  const traffic =
    ordersPerDay *
    growthPerMonth ** months *
    SEASON_BY_MONTH[date.getUTCMonth()] *
    TRAFFIC_BY_WEEKDAY[date.getUTCDay()] *
    (LOWEST_TRAFFIC_FACTOR + random() * TRAFFIC_FACTOR_RANGE);

  return Array.from({ length: Math.round(traffic) }, () => {
    const { name: product, priceCents } = chooseProduct(random);
    const cents = Math.round(
      priceCents * (LOWEST_PRICE_FACTOR + random() * PRICE_FACTOR_RANGE),
    );
    return { branch: name, product, soldOn, total: (cents / 100).toFixed(2) };
  });
}

export function demoSales({
  firstDay,
  from,
  to,
}: DemoSalesOptions): DemoSale[] {
  return daysOf({ from, to }).flatMap((day) =>
    BRANCHES.flatMap((branch) => salesOfDay(branch, day, firstDay)),
  );
}
