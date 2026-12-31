import "server-only";

import type { Period } from "@/features/charts/periods";
import type { Prisma } from "@/generated/prisma/client";
import type { OrgContext } from "@/shared/lib/auth/org-context";
import { prisma } from "@/shared/lib/prisma";
import { dateColumnToDay, dayToDateColumn } from "@/shared/lib/timezone";
import type { ProductRevenue } from "../contracts/sales.types";
import { saleScope } from "./sale-scope";

const CENTS = 2;
const PRODUCTS_SHOWN = 5;

export interface SalesFilter {
  organizationId: string;
  branchId?: string;
}

export interface SalesTotals {
  revenue: string;
  orders: number;
  averageOrder: string | null;
}

function asRevenue(sum: Prisma.Decimal | null): string {
  return sum?.toFixed(CENTS) ?? "0.00";
}

function soldIn({ from, to }: Period) {
  return { gte: dayToDateColumn(from), lte: dayToDateColumn(to) };
}

export async function salesTotals(
  context: OrgContext,
  filter: SalesFilter,
  period: Period,
): Promise<SalesTotals> {
  const { _sum, _avg, _count } = await prisma.sale.aggregate({
    where: saleScope.where(context, { ...filter, soldOn: soldIn(period) }),
    _sum: { total: true },
    _avg: { total: true },
    _count: true,
  });
  return {
    revenue: asRevenue(_sum.total),
    orders: _count,
    averageOrder: _avg.total?.toFixed(CENTS) ?? null,
  };
}

export async function firstSaleDay(
  context: OrgContext,
  filter: SalesFilter,
): Promise<string | null> {
  const { _min } = await prisma.sale.aggregate({
    where: saleScope.where(context, { ...filter }),
    _min: { soldOn: true },
  });
  return _min.soldOn && dateColumnToDay(_min.soldOn);
}

export async function revenueOfBranches(
  context: OrgContext,
  filter: SalesFilter,
  period: Period,
): Promise<Map<string, string>> {
  const rows = await prisma.sale.groupBy({
    by: ["branchId"],
    where: saleScope.where(context, { ...filter, soldOn: soldIn(period) }),
    _sum: { total: true },
  });
  return new Map(
    rows.map(({ branchId, _sum }) => [branchId, asRevenue(_sum.total)]),
  );
}

export async function bestProducts(
  context: OrgContext,
  filter: SalesFilter,
  period: Period,
): Promise<ProductRevenue[]> {
  const rows = await prisma.sale.groupBy({
    by: ["product"],
    where: saleScope.where(context, { ...filter, soldOn: soldIn(period) }),
    _sum: { total: true },
    orderBy: [{ _sum: { total: "desc" } }, { product: "asc" }],
    take: PRODUCTS_SHOWN,
  });
  return rows.map(({ product, _sum }) => ({
    product,
    revenue: asRevenue(_sum.total),
  }));
}
