import { getTranslations, setRequestLocale } from "next-intl/server";
import { CreateRequestForm } from "@/features/requests/components/create-request-form";
import { RequestsTable } from "@/features/requests/components/requests-table";
import { readRequestListFilters } from "@/features/requests/contracts/request-list.schemas";
import { listRequestsQuery } from "@/features/requests/services/queries/list-requests-query";
import { requestRows } from "@/features/requests/services/request-rows";
import { PageHeader } from "@/shared/components/page-header";
import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";

interface RequestsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function RequestsPage({
  params,
  searchParams,
}: RequestsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const context = await requireModuleAccess("requests");
  const input = await searchParams;
  const [t, result] = await Promise.all([
    getTranslations("requests"),
    listRequestsQuery(input),
  ]);
  const items = await requestRows(context, result.items);

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} />
      <CreateRequestForm />
      <RequestsTable
        result={{ ...result, items }}
        filters={readRequestListFilters(input)}
      />
    </div>
  );
}
