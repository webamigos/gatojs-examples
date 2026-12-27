import { vi } from "vitest";
import {
  type InMemoryStorage,
  useInMemoryStorage as openInMemoryStorage,
} from "@/features/storage/testing";
import { auth } from "@/shared/lib/auth";
import { newId } from "@/shared/lib/ids";
import { prisma } from "@/shared/lib/prisma";
import { withoutTenantScope } from "@/shared/lib/tenant-scope";
import {
  createOrganization,
  createSession,
  createUser,
  resetDatabase,
} from "@/test/integration/database";
import type { DocumentKind } from "../contracts/document-kinds";

type GetSession = typeof auth.api.getSession;

export interface World {
  anna: string;
  carol: string;
  dan: string;
  service: string;
  acme: string;
  globex: string;
  storage: InMemoryStorage;
}

interface FileInput {
  by: string;
  organizationId: string;
  fileName?: string;
  purpose?: string;
}

interface DocumentInput extends FileInput {
  title: string;
  kind: DocumentKind;
  date: string;
  createdAt?: string;
}

export const PDF = new TextEncoder().encode(
  "%PDF-1.7\n1 0 obj\n<<>>\nendobj\n",
);

export const TO_SIGN_IN = {
  digest: "NEXT_REDIRECT;replace;/sign-in;307;",
};

let resetStorage: (() => void) | undefined;

function setSession(value: object | null): void {
  vi.spyOn(auth.api, "getSession").mockImplementation(
    (async () => value) as unknown as GetSession,
  );
}

async function person(
  name: string,
  role: "user" | "superadmin" = "user",
): Promise<string> {
  const { id } = await createUser({ email: `${name}@example.com`, role });
  return id;
}

export async function createWorld(): Promise<World> {
  await resetDatabase();
  resetStorage?.();
  const { storage, reset } = openInMemoryStorage();
  resetStorage = reset;
  setSession(null);
  const anna = await person("anna");
  const carol = await person("carol");
  const dan = await person("dan");
  const service = await person("service", "superadmin");
  const acme = await createOrganization({
    name: "Acme",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    members: [
      { userId: anna, role: "admin" },
      { userId: carol, role: "member" },
    ],
  });
  const globex = await createOrganization({
    name: "Globex",
    createdAt: new Date("2026-02-01T00:00:00.000Z"),
    members: [
      { userId: anna, role: "admin" },
      { userId: dan, role: "member" },
    ],
  });
  return {
    anna,
    carol,
    dan,
    service,
    acme: acme.id,
    globex: globex.id,
    storage,
  };
}

export async function signInAs(
  userId: string,
  organizationId: string,
  role: "user" | "superadmin" = "user",
): Promise<void> {
  const session = await createSession({
    userId,
    activeOrganizationId: organizationId,
  });
  setSession({
    user: { id: userId, role },
    session: { id: session.id, activeOrganizationId: organizationId },
  });
}

export function signOut(): void {
  setSession(null);
}

export async function storeFile(
  { storage }: World,
  {
    by,
    organizationId,
    fileName = "file.pdf",
    purpose = "customer-document",
  }: FileInput,
): Promise<string> {
  const id = newId();
  const key = `orgs/${organizationId}/${purpose}/${id}.pdf`;
  await storage.put(key, PDF, "application/pdf");
  await withoutTenantScope("test setup", () =>
    prisma.upload.create({
      data: {
        id,
        organizationId,
        uploadedById: by,
        purpose,
        key,
        fileName,
        mimeType: "application/pdf",
        size: PDF.byteLength,
        visibility: "ORGANIZATION",
      },
    }),
  );
  return id;
}

export async function saveDocument(
  world: World,
  { title, kind, date, createdAt, ...file }: DocumentInput,
): Promise<{ id: string; uploadId: string }> {
  const uploadId = await storeFile(world, file);
  return withoutTenantScope("test setup", () =>
    prisma.customerDocument.create({
      data: {
        organizationId: file.organizationId,
        createdById: file.by,
        uploadId,
        fileName: file.fileName ?? "file.pdf",
        title,
        kind,
        date: new Date(`${date}T00:00:00.000Z`),
        createdAt,
      },
      select: { id: true, uploadId: true },
    }),
  );
}

export async function savedDocuments() {
  return withoutTenantScope("test assertion", () =>
    prisma.customerDocument.findMany({
      select: {
        id: true,
        organizationId: true,
        createdById: true,
        uploadId: true,
        fileName: true,
        title: true,
        kind: true,
        date: true,
      },
      orderBy: { createdAt: "asc" },
    }),
  );
}

export async function storedUploadIds(): Promise<string[]> {
  const rows = await withoutTenantScope("test assertion", () =>
    prisma.upload.findMany({
      select: { id: true },
      orderBy: { createdAt: "asc" },
    }),
  );
  return rows.map(({ id }) => id);
}

export async function auditedDocumentActions(organizationId: string) {
  return withoutTenantScope("test assertion", () =>
    prisma.auditLog.findMany({
      where: { organizationId, action: { startsWith: "document." } },
      select: { action: true, userId: true, entityId: true },
      orderBy: { createdAt: "asc" },
    }),
  );
}

// WHY: the webhooks module writes one outbox row for each emitted event, so the row shows
// the event without a fake subscriber.
export async function sentDocumentEvents(organizationId: string) {
  const rows = await withoutTenantScope("test assertion", () =>
    prisma.jobOutbox.findMany({
      where: { organizationId, job: "webhooks.fan-out" },
      select: { envelope: true },
      orderBy: { createdAt: "asc" },
    }),
  );
  return rows
    .map(
      ({ envelope }) =>
        (envelope as unknown as { payload: { type: string; data: unknown } })
          .payload,
    )
    .filter(({ type }) => type.startsWith("documents."))
    .map(({ type, data }) => ({ type, data }));
}
