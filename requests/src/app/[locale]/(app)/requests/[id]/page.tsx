import { ArrowLeft } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { RequestDetails } from "@/features/requests/components/request-details";
import { RequestSummary } from "@/features/requests/components/request-summary";
import { requestWorkflow } from "@/features/requests/request-workflow";
import { transitionRequestCommand } from "@/features/requests/services/commands/transition-request-command";
import { getRequestQuery } from "@/features/requests/services/queries/get-request-query";
import { requestRows } from "@/features/requests/services/request-rows";
import { StatusBadge } from "@/features/workflows/components/status-badge";
import { StatusHistory } from "@/features/workflows/components/status-history";
import { TransitionActions } from "@/features/workflows/components/transition-actions";
import { Link } from "@/i18n/routing";
import { PageHeader } from "@/shared/components/page-header";
import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";

interface RequestPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export default async function RequestPage({ params }: RequestPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const context = await requireModuleAccess("requests");
  const request = await getRequestQuery(id);
  if (request === null) {
    notFound();
  }
  const t = await getTranslations("requests");
  const [row] = await requestRows(context, [request]);

  return (
    <div className="space-y-6">
      <Link
        href="/requests"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("title")}
      </Link>
      <PageHeader
        title={row.title}
        description={row.number}
        actions={
          <>
            <StatusBadge view={row.statusView} note={row.approvalNote} />
            <TransitionActions
              action={transitionRequestCommand}
              recordId={row.id}
              recordLabel={row.number}
              status={row.status}
              transitions={row.transitions}
              summary={
                <RequestSummary
                  title={row.title}
                  amountCents={row.amountCents}
                  authorName={row.authorName}
                />
              }
            />
          </>
        }
      />
      <RequestDetails request={row} />
      <section aria-labelledby="request-history" className="space-y-2">
        <h2 id="request-history" className="text-lg font-semibold">
          {t("history")}
        </h2>
        <StatusHistory workflow={requestWorkflow} recordId={row.id} />
      </section>
    </div>
  );
}
