import { getTranslations, setRequestLocale } from "next-intl/server";
import { NewReportForm } from "@/features/reports/components/new-report-form";
import { listReportsQuery } from "@/features/reports/services/queries/list-reports-query";
import { PageHeader } from "@/shared/components/page-header";
import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";

interface ReportsPageProps {
  params: Promise<{ locale: string }>;
}

export default async function ReportsPage({ params }: ReportsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireModuleAccess("reports");
  const t = await getTranslations("reports");
  const reports = await listReportsQuery();

  return (
    <div className="space-y-4">
      <PageHeader title={t("title")} />
      <NewReportForm />
      {reports.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      )}
      <ul>
        {reports.map((report) => (
          <li key={report.id}>{report.title}</li>
        ))}
      </ul>
    </div>
  );
}
