import type { useTranslations } from "next-intl";
import type { ColumnDef, Row } from "@/components/ui/data-table";
import { StatusBadge } from "@/features/workflows/components/status-badge";
import { TransitionActions } from "@/features/workflows/components/transition-actions";
import { Link } from "@/i18n/routing";
import { stickyActionsColumn } from "@/shared/components/list/list-columns";
import { OrganizationTime } from "@/shared/components/timezone/organization-time";
import type { RequestRow } from "../contracts/request.types";
import { transitionRequestCommand } from "../services/commands/transition-request-command";
import { RequestAmount } from "./request-amount";
import { RequestSummary } from "./request-summary";

interface CellProps {
  row: Row<RequestRow>;
}

function NumberCell({ row }: CellProps) {
  const { id, number } = row.original;
  return (
    <Link
      href={`/requests/${id}`}
      className="font-medium underline-offset-4 hover:underline"
    >
      {number}
    </Link>
  );
}

function AmountCell({ row }: CellProps) {
  return <RequestAmount amountCents={row.original.amountCents} />;
}

function StatusCell({ row }: CellProps) {
  const { statusView, approvalNote } = row.original;
  return <StatusBadge view={statusView} note={approvalNote} />;
}

function CreatedCell({ row }: CellProps) {
  return <OrganizationTime date={row.original.createdAt} />;
}

function ActionsCell({ row }: CellProps) {
  const { id, number, title, amountCents, authorName, status, transitions } =
    row.original;
  return (
    <div className="flex justify-end">
      <TransitionActions
        action={transitionRequestCommand}
        recordId={id}
        recordLabel={number}
        status={status}
        transitions={transitions}
        summary={
          <RequestSummary
            title={title}
            amountCents={amountCents}
            authorName={authorName}
          />
        }
      />
    </div>
  );
}

export function buildRequestColumns(
  t: ReturnType<typeof useTranslations<"requests">>,
): ColumnDef<RequestRow>[] {
  return [
    {
      accessorKey: "number",
      header: t("column-number"),
      meta: { label: t("column-number") },
      enableSorting: false,
      cell: NumberCell,
    },
    {
      accessorKey: "status",
      header: t("column-status"),
      meta: { label: t("column-status") },
      enableSorting: false,
      cell: StatusCell,
    },
    {
      accessorKey: "title",
      header: t("column-title"),
      meta: { label: t("column-title") },
      sortDescFirst: false,
    },
    {
      accessorKey: "amountCents",
      header: t("column-amount"),
      meta: { label: t("column-amount") },
      cell: AmountCell,
    },
    {
      accessorKey: "authorName",
      header: t("column-author"),
      meta: { label: t("column-author") },
      enableSorting: false,
    },
    {
      accessorKey: "createdAt",
      header: t("column-created"),
      meta: { label: t("column-created") },
      sortDescFirst: true,
      cell: CreatedCell,
    },
    { ...stickyActionsColumn(t("column-actions")), cell: ActionsCell },
  ];
}
