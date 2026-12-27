"use client";

import { useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  FILTER_ALL,
  type ListUrlParams,
} from "@/shared/hooks/use-list-url-params";
import { DOCUMENT_KINDS, type DocumentKind } from "../contracts/document-kinds";

interface KindFilterProps extends Pick<ListUrlParams, "setFilter"> {
  kind: DocumentKind | undefined;
}

export function KindFilter({ kind, setFilter }: KindFilterProps) {
  const t = useTranslations("documents");
  return (
    <Select
      value={kind ?? FILTER_ALL}
      onValueChange={(next) => setFilter("kind", next)}
    >
      <SelectTrigger className="w-44" aria-label={t("filter-kind")}>
        <span className="min-w-0 truncate">
          {kind === undefined ? t("filter-all") : t(`kind-${kind}`)}
        </span>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={FILTER_ALL}>{t("filter-all")}</SelectItem>
        {DOCUMENT_KINDS.map((option) => (
          <SelectItem key={option} value={option}>
            {t(`kind-${option}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
