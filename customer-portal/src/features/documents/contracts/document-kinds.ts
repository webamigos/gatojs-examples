export const STAFF_DOCUMENT_KINDS = [
  "OFFER",
  "ORDER",
  "DELIVERY_NOTE",
  "INVOICE",
] as const;

export const FROM_CUSTOMER = "FROM_CUSTOMER";

export const DOCUMENT_KINDS = [...STAFF_DOCUMENT_KINDS, FROM_CUSTOMER] as const;

export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export type StaffDocumentKind = (typeof STAFF_DOCUMENT_KINDS)[number];
