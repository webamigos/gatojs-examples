import { saleScope } from "@/features/sales/services/sale-scope";
import gatoConfig from "@/gato.config";
import { prisma } from "@/shared/lib/prisma";
import {
  calendarDayInTimeZone,
  dateColumnToDay,
  dayToDateColumn,
  resolveTimezone,
} from "@/shared/lib/timezone";
import { DEMO_BRANCHES, demoSales } from "./demo-sales-plan";

const MONTHS_OF_HISTORY = 14;
const ROWS_PER_INSERT = 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

async function today(organizationId: string): Promise<string> {
  const { timezone } = await prisma.organization.findUniqueOrThrow({
    where: { id: organizationId },
    select: { timezone: true },
  });
  return calendarDayInTimeZone(
    new Date(),
    resolveTimezone(timezone, gatoConfig.timezone),
  );
}

function firstDayOfHistory(lastDay: string): string {
  const date = dayToDateColumn(lastDay);
  return dateColumnToDay(
    new Date(
      Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth() + 1 - MONTHS_OF_HISTORY,
        1,
      ),
    ),
  );
}

function dayAfter(date: Date): string {
  return dateColumnToDay(new Date(date.getTime() + DAY_MS));
}

async function branchIds(
  organizationId: string,
  managers: Readonly<Record<string, string>>,
): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const name of DEMO_BRANCHES) {
    const { id } = await prisma.branch.upsert({
      where: { organizationId_name: { organizationId, name } },
      create: { organizationId, name, managerId: managers[name] },
      update: {},
      select: { id: true },
    });
    ids.set(name, id);
  }
  return ids;
}

export async function createDemoSales(
  organizationId: string,
  managers: Readonly<Record<string, string>>,
): Promise<void> {
  const ids = await branchIds(organizationId, managers);
  const { _min, _max } = await prisma.sale.aggregate({
    where: { organizationId, ...saleScope.every("the demo data") },
    _min: { soldOn: true },
    _max: { soldOn: true },
  });
  const to = await today(organizationId);
  const firstDay =
    _min.soldOn === null ? firstDayOfHistory(to) : dateColumnToDay(_min.soldOn);
  const from = _max.soldOn === null ? firstDay : dayAfter(_max.soldOn);
  if (from > to) {
    return;
  }
  const rows = demoSales({ firstDay, from, to }).map(
    ({ branch, product, soldOn, total }) => ({
      organizationId,
      branchId: ids.get(branch) ?? "",
      product,
      soldOn: dayToDateColumn(soldOn),
      total,
    }),
  );
  await prisma.$transaction(async (tx) => {
    for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
      await tx.sale.createMany({
        data: rows.slice(start, start + ROWS_PER_INSERT),
      });
    }
  });
}
