import { useTranslations } from "next-intl";
import { OrganizationTime } from "@/shared/components/timezone/organization-time";
import type { RequestRow } from "../contracts/request.types";
import { RequestAmount } from "./request-amount";

export function RequestDetails({ request }: { request: RequestRow }) {
  const t = useTranslations("requests");
  return (
    <dl className="flex flex-wrap gap-x-12 gap-y-4 text-sm">
      <div className="space-y-1">
        <dt className="text-muted-foreground">{t("column-amount")}</dt>
        <dd>
          <RequestAmount amountCents={request.amountCents} />
        </dd>
      </div>
      <div className="space-y-1">
        <dt className="text-muted-foreground">{t("column-author")}</dt>
        <dd>{request.authorName}</dd>
      </div>
      <div className="space-y-1">
        <dt className="text-muted-foreground">{t("column-created")}</dt>
        <dd>
          <OrganizationTime date={request.createdAt} />
        </dd>
      </div>
    </dl>
  );
}
