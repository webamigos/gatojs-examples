import { z } from "zod";
import {
  readListParams,
  toRecord,
  valueOrUndefined,
  type ListParams,
} from "@/shared/lib/list/list-params";
import { offsetWindowFields } from "@/shared/lib/list/offset-window";
import { DOCUMENT_KINDS, type DocumentKind } from "./document-kinds";

const DOCUMENT_LIST_SORT_COLUMNS = ["title", "date"] as const;

export interface DocumentListFilters extends ListParams<
  (typeof DOCUMENT_LIST_SORT_COLUMNS)[number]
> {
  kind: DocumentKind | undefined;
}

export function readDocumentListFilters(input: unknown): DocumentListFilters {
  return {
    ...readListParams(input, {
      sortColumns: DOCUMENT_LIST_SORT_COLUMNS,
      defaultSort: { sortBy: "date", sortDir: "desc" },
    }),
    kind: valueOrUndefined(z.enum(DOCUMENT_KINDS), toRecord(input).kind),
  };
}

const numberFromUrl = z.string().regex(/^\d+$/).transform(Number);

export const documentWindowSchema = z.object({
  limit: numberFromUrl.optional().pipe(offsetWindowFields.limit),
  offset: numberFromUrl.optional().pipe(offsetWindowFields.offset),
});
