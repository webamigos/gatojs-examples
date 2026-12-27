import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DocumentRow } from "@/features/documents/contracts/document.types";
import type { PaginatedResult } from "@/shared/types/common";

const { requireModuleAccess, listDocumentsQuery, customerNameQuery } =
  vi.hoisted(() => ({
    requireModuleAccess: vi.fn(),
    listDocumentsQuery: vi.fn(),
    customerNameQuery: vi.fn(),
  }));

vi.mock(
  "next-intl/server",
  async () =>
    (await import("@/features/documents/__tests__/next-fixture")).englishIntl,
);
vi.mock(
  "@/i18n/routing",
  async () =>
    (
      await import("@/features/documents/components/__tests__/documents-ui-fixture")
    ).routing,
);
vi.mock(
  "next/navigation",
  async () =>
    (
      await import("@/features/documents/components/__tests__/documents-ui-fixture")
    ).navigation,
);
vi.mock("@/shared/lib/auth/require-module-access", () => ({
  requireModuleAccess,
}));
vi.mock("@/features/documents/services/queries/list-documents-query", () => ({
  listDocumentsQuery,
}));
vi.mock("@/features/documents/services/queries/customer-name-query", () => ({
  customerNameQuery,
}));
vi.mock("@/features/documents/services/commands/add-document-command", () => ({
  addDocumentCommand: vi.fn(),
}));
vi.mock("@/features/documents/services/commands/send-document-command", () => ({
  sendDocumentCommand: vi.fn(),
}));
vi.mock(
  "@/features/documents/services/commands/delete-document-command",
  () => ({ deleteDocumentCommand: vi.fn() }),
);

import { renderInApp } from "@/features/documents/components/__tests__/documents-ui-fixture";
import DocumentsPage from "../page";

const ONE_OFFER: PaginatedResult<DocumentRow> = {
  items: [
    {
      id: "0190a000-0000-7000-8000-00000000d001",
      title: "Offer 1",
      kind: "OFFER",
      date: "2027-01-20",
      addedBy: "anna",
      fileName: "offer.pdf",
      fileUrl: "/api/uploads/0190a000-0000-7000-8000-00000000f001",
    },
  ],
  totalItems: 1,
  totalPages: 1,
  currentPage: 1,
  pageSize: 10,
};

async function renderPageAs(orgRole: "member" | "admin") {
  requireModuleAccess.mockResolvedValue({
    userId: "u1",
    organizationId: "0190a000-0000-7000-8000-00000000a001",
    orgRole,
    memberRole: orgRole,
    userRole: "user",
    serviceMode: false,
    timezone: "UTC",
  });
  renderInApp(
    await DocumentsPage({
      params: Promise.resolve({ locale: "en" }),
      searchParams: Promise.resolve({}),
    }),
  );
}

beforeEach(() => {
  listDocumentsQuery.mockResolvedValue(ONE_OFFER);
  customerNameQuery.mockResolvedValue("Acme");
});

describe("/documents", () => {
  it("lets a member send a file and delete nothing", async () => {
    await renderPageAs("member");

    expect(screen.getByText("Send a file to Brightline")).toBeVisible();
    expect(screen.getByRole("button", { name: "Send file" })).toBeVisible();
    expect(screen.queryByText("Add a document")).not.toBeInTheDocument();
    expect(screen.getByText("Offer 1")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /^Delete/ }),
    ).not.toBeInTheDocument();
  });

  it("lets an admin add and delete documents", async () => {
    await renderPageAs("admin");

    expect(screen.getByText("Add a document")).toBeVisible();
    expect(screen.getByRole("button", { name: "Add document" })).toBeVisible();
    expect(
      screen.queryByText("Send a file to Brightline"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Delete Offer 1" }),
    ).toBeVisible();
  });

  it("is protected by access to the module documents", async () => {
    requireModuleAccess.mockRejectedValue(new Error("no access"));

    await expect(
      DocumentsPage({
        params: Promise.resolve({ locale: "en" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("no access");
    expect(requireModuleAccess).toHaveBeenCalledWith("documents");
    expect(listDocumentsQuery).not.toHaveBeenCalled();
  });
});
