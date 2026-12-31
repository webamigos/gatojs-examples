import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarList } from "@/features/charts/components/bar-list";
import { PeriodFilter } from "@/features/charts/components/period-filter";
import { StatTile } from "@/features/charts/components/stat-tile";
import { TimeChart } from "@/features/charts/components/time-chart";
import { BranchFilter } from "@/features/sales/components/branch-filter";
import { readSalesFilters } from "@/features/sales/contracts/sales-filters";
import { SALES_PATH, salesHref } from "@/features/sales/sales-address";
import { getSalesOverviewQuery } from "@/features/sales/services/queries/get-sales-overview-query";
import { PageHeader } from "@/shared/components/page-header";
import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";
import { calendarDayInTimeZone } from "@/shared/lib/timezone";

const EUROS = { kind: "money", currency: "EUR" } as const;
const COUNT = { kind: "number" } as const;

interface SalesPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SalesPage({
  params,
  searchParams,
}: SalesPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { timezone } = await requireModuleAccess("sales");
  const today = calendarDayInTimeZone(new Date(), timezone);
  const { chosen, branchId } = readSalesFilters(await searchParams, today);
  const [t, overview] = await Promise.all([
    getTranslations("sales"),
    getSalesOverviewQuery({ period: chosen, branchId }),
  ]);
  const { branches, branch, step } = overview;
  const hasChoice = branches.length > 1;
  const onlyBranch = hasChoice ? undefined : branches.at(0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        description={
          onlyBranch && t("description-branch", { name: onlyBranch.name })
        }
      />
      {branches.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("no-branch")}</p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end [&>div]:flex-wrap">
        <PeriodFilter pathname={SALES_PATH} chosen={chosen} />
        {hasChoice && (
          <BranchFilter
            branches={branches}
            chosen={branch}
            className={chosen.choice === "custom" ? "sm:mb-5" : undefined}
          />
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <StatTile
          label={t("revenue")}
          {...overview.revenue}
          format={EUROS}
          goodDirection="up"
        />
        <StatTile
          label={t("orders")}
          {...overview.orders}
          format={COUNT}
          goodDirection="up"
        />
        <StatTile
          label={t("average-order")}
          {...overview.averageOrder}
          format={EUROS}
          goodDirection="up"
        />
      </div>
      <Card>
        <CardContent>
          <TimeChart
            title={t(`revenue-by-${step}`)}
            kind="stacked"
            step={step}
            days={overview.days}
            series={overview.series}
            format={EUROS}
            emptyText={t("empty")}
          />
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("branch-ranking")}</CardTitle>
          </CardHeader>
          <CardContent>
            <BarList
              label={t("branch-ranking")}
              items={overview.bestBranches.map(({ id, name, revenue }) => ({
                key: id,
                label: name,
                value: revenue,
                href: salesHref(chosen, id),
              }))}
              format={EUROS}
              emptyText={t("empty")}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("product-ranking")}</CardTitle>
          </CardHeader>
          <CardContent>
            <BarList
              label={t("product-ranking")}
              items={overview.bestProducts.map(({ product, revenue }) => ({
                key: product,
                label: product,
                value: revenue,
              }))}
              format={EUROS}
              emptyText={t("empty")}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
