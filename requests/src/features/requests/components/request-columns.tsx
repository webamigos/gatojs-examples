import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { ColumnDef, Row } from "@/components/ui/data-table";
import { OrganizationTime } from "@/shared/components/timezone/organization-time";
import type { RequestRow } from "../contracts/request.types";
import { DecisionButtons } from "./decision-buttons";

interface CellProps {
  row: Row<RequestRow>;
}

const statusVariants = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "destructive",
} as const;

function AmountCell({ row }: CellProps) {
  const format = useFormatter();
  return format.number(row.original.amountCents / 100, {
    style: "currency",
    currency: "EUR",
  });
}

function StatusCell({ row }: CellProps) {
  const t = useTranslations("requests");
  const { status } = row.original;
  return (
    <Badge variant={statusVariants[status]}>{t(`status-${status}`)}</Badge>
  );
}

function CreatedCell({ row }: CellProps) {
  return <OrganizationTime date={row.original.createdAt} />;
}

function DecisionCell({ row }: CellProps) {
  const { id, number, status } = row.original;
  return status === "PENDING" ? (
    <DecisionButtons requestId={id} number={number} />
  ) : null;
}

export function buildRequestColumns(
  t: ReturnType<typeof useTranslations<"requests">>,
  canDecide: boolean,
): ColumnDef<RequestRow>[] {
  const columns: ColumnDef<RequestRow>[] = [
    {
      accessorKey: "number",
      header: t("field-number"),
      enableSorting: false,
    },
    { accessorKey: "title", header: t("column-title"), sortDescFirst: false },
    {
      accessorKey: "amountCents",
      header: t("column-amount"),
      cell: AmountCell,
    },
    {
      accessorKey: "authorName",
      header: t("column-author"),
      enableSorting: false,
    },
    {
      accessorKey: "status",
      header: t("column-status"),
      enableSorting: false,
      cell: StatusCell,
    },
    {
      accessorKey: "createdAt",
      header: t("column-created"),
      sortDescFirst: true,
      cell: CreatedCell,
    },
  ];
  if (!canDecide) {
    return columns;
  }
  return [
    ...columns,
    {
      id: "decision",
      header: t("column-actions"),
      enableSorting: false,
      cell: DecisionCell,
    },
  ];
}
