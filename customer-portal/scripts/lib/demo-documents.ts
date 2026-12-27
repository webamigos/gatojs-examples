import { DOCUMENT_UPLOAD_PURPOSE } from "@/features/documents/contracts/document-file";
import type { DocumentKind } from "@/features/documents/contracts/document-kinds";
import {
  organizationScope,
  putObject,
  storageKey,
} from "@/features/storage/api";
import { trackAudit } from "@/shared/lib/audit";
import { newId } from "@/shared/lib/ids";
import { prisma } from "@/shared/lib/prisma";
import { createDemoPdf } from "./demo-pdf";

const PDF = "application/pdf";
const DAY_MS = 24 * 60 * 60 * 1000;

interface DemoDocument {
  title: string;
  kind: DocumentKind;
  fileName: string;
  daysAgo: number;
}

export interface DemoCustomer {
  organizationId: string;
  name: string;
  staffId: string;
  customerId: string;
  documents: DemoDocument[];
}

export const ACME_DOCUMENTS: DemoDocument[] = [
  {
    title: "Offer 118: folding boxes, 5000 pieces",
    kind: "OFFER",
    fileName: "offer-118.pdf",
    daysAgo: 41,
  },
  {
    title: "Print file: box with the new logo",
    kind: "FROM_CUSTOMER",
    fileName: "box-new-logo.pdf",
    daysAgo: 38,
  },
  {
    title: "Order 2041: folding boxes, 5000 pieces",
    kind: "ORDER",
    fileName: "order-2041.pdf",
    daysAgo: 36,
  },
  {
    title: "Delivery note 2041",
    kind: "DELIVERY_NOTE",
    fileName: "delivery-note-2041.pdf",
    daysAgo: 20,
  },
  {
    title: "Invoice 557: folding boxes",
    kind: "INVOICE",
    fileName: "invoice-557.pdf",
    daysAgo: 19,
  },
  {
    title: "Offer 131: labels on a roll",
    kind: "OFFER",
    fileName: "offer-131.pdf",
    daysAgo: 6,
  },
  {
    title: "Signed offer 131",
    kind: "FROM_CUSTOMER",
    fileName: "offer-131-signed.pdf",
    daysAgo: 3,
  },
];

export const GLOBEX_DOCUMENTS: DemoDocument[] = [
  {
    title: "Offer 122: shipping cartons, 1200 pieces",
    kind: "OFFER",
    fileName: "offer-122.pdf",
    daysAgo: 33,
  },
  {
    title: "Order 2047: shipping cartons, 1200 pieces",
    kind: "ORDER",
    fileName: "order-2047.pdf",
    daysAgo: 30,
  },
  {
    title: "Delivery address of the new warehouse",
    kind: "FROM_CUSTOMER",
    fileName: "new-warehouse.pdf",
    daysAgo: 28,
  },
  {
    title: "Delivery note 2047",
    kind: "DELIVERY_NOTE",
    fileName: "delivery-note-2047.pdf",
    daysAgo: 12,
  },
  {
    title: "Invoice 563: shipping cartons",
    kind: "INVOICE",
    fileName: "invoice-563.pdf",
    daysAgo: 11,
  },
  {
    title: "Offer 134: catalogues, 300 pieces",
    kind: "OFFER",
    fileName: "offer-134.pdf",
    daysAgo: 2,
  },
];

function dayBefore(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString().slice(0, 10);
}

async function storeDemoFile(customer: DemoCustomer, document: DemoDocument) {
  const { organizationId, name, staffId, customerId } = customer;
  const { title, kind, fileName, daysAgo } = document;
  const day = dayBefore(daysAgo);
  const content = createDemoPdf(title, [
    `Customer: ${name}`,
    `Date: ${day}`,
    "Brightline, print and packaging",
    "Sample document. Brightline does not exist.",
  ]);
  const uploadId = newId();
  const scope = organizationScope({ organizationId });
  const key = storageKey(scope, DOCUMENT_UPLOAD_PURPOSE, `${uploadId}.pdf`);
  await putObject(scope, key, content, PDF);
  const authorId = kind === "FROM_CUSTOMER" ? customerId : staffId;
  return {
    upload: {
      id: uploadId,
      organizationId,
      uploadedById: authorId,
      purpose: DOCUMENT_UPLOAD_PURPOSE,
      key,
      fileName,
      mimeType: PDF,
      size: content.byteLength,
      visibility: "ORGANIZATION" as const,
    },
    document: {
      id: newId(),
      organizationId,
      createdById: authorId,
      uploadId,
      fileName,
      title,
      kind,
      date: new Date(day),
    },
  };
}

export async function createDemoDocuments(
  customer: DemoCustomer,
): Promise<void> {
  const { organizationId } = customer;
  const existing = await prisma.customerDocument.count({
    where: { organizationId },
  });
  if (existing > 0) {
    return;
  }
  const stored = await Promise.all(
    customer.documents.map((document) => storeDemoFile(customer, document)),
  );
  await prisma.$transaction([
    prisma.upload.createMany({ data: stored.map(({ upload }) => upload) }),
    prisma.customerDocument.createMany({
      data: stored.map(({ document }) => document),
    }),
  ]);
  for (const { document } of stored) {
    const { id, createdById, title, kind, date } = document;
    await trackAudit({
      organizationId,
      actorUserId: createdById,
      action: "document.added",
      entityType: "customer_document",
      entityId: id,
      newData: { title, kind, date: date.toISOString().slice(0, 10) },
    });
  }
}
