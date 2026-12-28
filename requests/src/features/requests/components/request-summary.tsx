import { useTranslations } from "next-intl";
import type { RequestRow } from "../contracts/request.types";
import { RequestAmount } from "./request-amount";

export function RequestSummary({
  title,
  amountCents,
  authorName,
}: Pick<RequestRow, "title" | "amountCents" | "authorName">) {
  const t = useTranslations("requests");
  return (
    <dl className="space-y-1 text-sm">
      <dt className="sr-only">{t("column-title")}</dt>
      <dd className="font-medium">{title}</dd>
      <div className="flex gap-2">
        <dt className="text-muted-foreground">{t("column-amount")}</dt>
        <dd className="tabular-nums">
          <RequestAmount amountCents={amountCents} />
        </dd>
      </div>
      {authorName !== null && (
        <div className="flex gap-2">
          <dt className="text-muted-foreground">{t("column-author")}</dt>
          <dd>{authorName}</dd>
        </div>
      )}
    </dl>
  );
}
