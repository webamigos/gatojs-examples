"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { DataTableColumnVisibility } from "@/components/ui/data-table-column-visibility";
import { useColumnVisibility } from "@/components/ui/use-column-visibility";
import { ListPagination } from "@/shared/components/list/list-pagination";
import { ListRegion } from "@/shared/components/list/list-region";
import { SearchField } from "@/shared/components/list/search-field";
import { useListSorting } from "@/shared/hooks/use-list-sorting";
import { useListUrlParams } from "@/shared/hooks/use-list-url-params";
import { RowMayLeaveProvider, useRowFocus } from "@/shared/hooks/use-row-focus";
import type { PaginatedResult } from "@/shared/types/common";
import type { DocumentListFilters } from "../contracts/document-list.schemas";
import type { DocumentRow } from "../contracts/document.types";
import { buildDocumentColumns } from "./document-columns";
import { KindFilter } from "./kind-filter";

interface DocumentsTableProps {
  result: PaginatedResult<DocumentRow>;
  filters: DocumentListFilters;
  customer: string;
  canManage: boolean;
}

export function DocumentsTable({
  result,
  filters,
  customer,
  canManage,
}: DocumentsTableProps) {
  const t = useTranslations("documents");
  const { update, setFilter, isPending } = useListUrlParams("/documents");
  const { sorting, onSortingChange } = useListSorting(filters, update);
  const [columnVisibility, setColumnVisibility] =
    useColumnVisibility("documents");
  const columns = useMemo(
    () => buildDocumentColumns({ t, customer, canManage }),
    [t, customer, canManage],
  );
  const rowIds = useMemo(
    () => result.items.map(({ id }) => id),
    [result.items],
  );
  const { regionRef, rowMayLeave } = useRowFocus(rowIds);
  const isFiltered = filters.search !== undefined || filters.kind !== undefined;

  return (
    <div ref={regionRef} tabIndex={-1} className="space-y-4 outline-none">
      {result.totalItems === 0 && !isFiltered ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <SearchField
                label={t("search")}
                value={filters.search}
                update={update}
              />
              <KindFilter kind={filters.kind} setFilter={setFilter} />
            </div>
            <DataTableColumnVisibility
              columns={columns}
              visibility={columnVisibility}
              onVisibilityChange={setColumnVisibility}
            />
          </div>
          <ListRegion label={t("title")} isPending={isPending}>
            <Card className="py-0">
              <CardContent className="p-0">
                <RowMayLeaveProvider value={rowMayLeave}>
                  <DataTable
                    aria-label={t("title")}
                    columns={columns}
                    data={result.items}
                    getRowId={({ id }) => id}
                    sorting={sorting}
                    onSortingChange={onSortingChange}
                    enableMultiSort={false}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                  />
                </RowMayLeaveProvider>
              </CardContent>
            </Card>
            {result.items.length > 0 && (
              <ListPagination result={result} update={update} />
            )}
          </ListRegion>
        </>
      )}
    </div>
  );
}
