import { useTranslations } from "next-intl";
import { Download } from "lucide-react";
import { buttonVariants } from "@/components/ui/button-variants";
import type { ColumnDef, Row } from "@/components/ui/data-table";
import {
  LG_COLUMN,
  stickyActionsColumn,
} from "@/shared/components/list/list-columns";
import type { DocumentRow } from "../contracts/document.types";
import { DeleteDocumentButton } from "./delete-document-button";
import { DocumentDate, DocumentKindBadge } from "./document-details";

interface CellProps {
  row: Row<DocumentRow>;
}

const WIDER_THAN_PHONE_COLUMN = {
  className: "max-sm:hidden",
  cellClassName: "max-sm:hidden",
};

function TitleCell({ row }: CellProps) {
  const { title, fileName, date } = row.original;
  return (
    <div className="max-w-80 min-w-32 whitespace-normal wrap-anywhere">
      <p className="font-medium">{title}</p>
      <p className="text-xs text-muted-foreground">{fileName}</p>
      <p className="text-xs text-muted-foreground sm:hidden">
        <DocumentDate date={date} />
      </p>
    </div>
  );
}

function KindCell({ row }: CellProps) {
  return <DocumentKindBadge kind={row.original.kind} />;
}

function DateCell({ row }: CellProps) {
  return (
    <span className="text-sm whitespace-nowrap">
      <DocumentDate date={row.original.date} />
    </span>
  );
}

function DownloadLink({ row }: CellProps) {
  const t = useTranslations("documents");
  const { fileName, fileUrl } = row.original;
  return (
    <a
      href={fileUrl}
      download={fileName}
      aria-label={t("download-label", { name: fileName })}
      className={buttonVariants({ variant: "outline", size: "sm" })}
    >
      <Download aria-hidden="true" />
      <span className="max-sm:hidden">{t("download")}</span>
    </a>
  );
}

function CustomerActionsCell({ row }: CellProps) {
  return (
    <div className="flex justify-end">
      <DownloadLink row={row} />
    </div>
  );
}

function companyActionsCell(customer: string) {
  return function CompanyActionsCell({ row }: CellProps) {
    return (
      <div className="flex items-center justify-end gap-1">
        <DownloadLink row={row} />
        <DeleteDocumentButton document={row.original} customer={customer} />
      </div>
    );
  };
}

interface DocumentColumnsOptions {
  t: ReturnType<typeof useTranslations<"documents">>;
  customer: string;
  canManage: boolean;
}

export function buildDocumentColumns({
  t,
  customer,
  canManage,
}: DocumentColumnsOptions): ColumnDef<DocumentRow>[] {
  return [
    {
      accessorKey: "title",
      header: t("column-title"),
      meta: { label: t("column-title") },
      sortDescFirst: false,
      cell: TitleCell,
    },
    {
      accessorKey: "kind",
      header: t("column-kind"),
      meta: { label: t("column-kind") },
      enableSorting: false,
      cell: KindCell,
    },
    {
      accessorKey: "date",
      header: t("column-date"),
      meta: { label: t("column-date"), ...WIDER_THAN_PHONE_COLUMN },
      sortDescFirst: true,
      cell: DateCell,
    },
    {
      accessorKey: "addedBy",
      header: t("column-added-by"),
      meta: { label: t("column-added-by"), ...LG_COLUMN },
      enableSorting: false,
    },
    {
      ...stickyActionsColumn(t("column-actions")),
      cell: canManage ? companyActionsCell(customer) : CustomerActionsCell,
    },
  ];
}
