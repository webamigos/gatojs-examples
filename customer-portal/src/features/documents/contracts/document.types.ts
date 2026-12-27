import type { DocumentKind } from "./document-kinds";

export interface DocumentRow {
  id: string;
  title: string;
  kind: DocumentKind;
  date: string;
  addedBy: string | null;
  fileName: string;
  fileUrl: string;
}

export interface ApiDocument {
  id: string;
  title: string;
  kind: DocumentKind;
  date: string;
  fileName: string;
  createdAt: string;
}
