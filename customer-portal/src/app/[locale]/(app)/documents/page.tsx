import { getTranslations, setRequestLocale } from "next-intl/server";
import { DocumentForm } from "@/features/documents/components/document-form";
import { DocumentsTable } from "@/features/documents/components/documents-table";
import { readDocumentListFilters } from "@/features/documents/contracts/document-list.schemas";
import { customerNameQuery } from "@/features/documents/services/queries/customer-name-query";
import { listDocumentsQuery } from "@/features/documents/services/queries/list-documents-query";
import { PageHeader } from "@/shared/components/page-header";
import { can } from "@/shared/lib/auth/permissions";
import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";
import { calendarDayInTimeZone } from "@/shared/lib/timezone";

interface DocumentsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function DocumentsPage({
  params,
  searchParams,
}: DocumentsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const context = await requireModuleAccess("documents");
  const input = await searchParams;
  const [t, customer, result] = await Promise.all([
    getTranslations("documents"),
    customerNameQuery(),
    listDocumentsQuery(input),
  ]);
  const canManage = can(context, "documents.manage");

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        description={t("description", { customer })}
      />
      <DocumentForm
        key={context.organizationId}
        mode={canManage ? "add" : "send"}
        customer={customer}
        today={calendarDayInTimeZone(new Date(), context.timezone)}
      />
      <DocumentsTable
        result={result}
        filters={readDocumentListFilters(input)}
        customer={customer}
        canManage={canManage}
      />
    </div>
  );
}
