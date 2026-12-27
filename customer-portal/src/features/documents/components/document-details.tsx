import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { DocumentKind } from "../contracts/document-kinds";

const KIND_BADGE = {
  OFFER: "info",
  ORDER: "violet",
  DELIVERY_NOTE: "cyan",
  INVOICE: "success",
  FROM_CUSTOMER: "warning",
} as const satisfies Record<DocumentKind, string>;

export function DocumentKindBadge({ kind }: { kind: DocumentKind }) {
  const t = useTranslations("documents");
  return <Badge variant={KIND_BADGE[kind]}>{t(`kind-${kind}`)}</Badge>;
}

export function DocumentDate({ date }: { date: string }) {
  const format = useFormatter();
  return format.dateTime(new Date(date), {
    dateStyle: "medium",
    timeZone: "UTC",
  });
}
