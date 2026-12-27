import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { deleteDocumentCommand } = vi.hoisted(() => ({
  deleteDocumentCommand: vi.fn(),
}));

vi.mock(
  "@/i18n/routing",
  async () => (await import("./documents-ui-fixture")).routing,
);
vi.mock(
  "next/navigation",
  async () => (await import("./documents-ui-fixture")).navigation,
);
vi.mock("../../services/commands/delete-document-command", () => ({
  deleteDocumentCommand,
}));

import type { DocumentListFilters } from "../../contracts/document-list.schemas";
import type { DocumentRow } from "../../contracts/document.types";
import { DocumentsTable } from "../documents-table";
import { renderInApp } from "./documents-ui-fixture";

const OFFER: DocumentRow = {
  id: "0190a000-0000-7000-8000-00000000d001",
  title: "Offer 1",
  kind: "OFFER",
  date: "2027-01-20",
  addedBy: "anna",
  fileName: "offer.pdf",
  fileUrl: "/api/uploads/0190a000-0000-7000-8000-00000000f001",
};

const INVOICE: DocumentRow = {
  id: "0190a000-0000-7000-8000-00000000d002",
  title: "Invoice 7",
  kind: "INVOICE",
  date: "2027-01-25",
  addedBy: null,
  fileName: "invoice.pdf",
  fileUrl: "/api/uploads/0190a000-0000-7000-8000-00000000f002",
};

function renderTable({
  items = [INVOICE, OFFER],
  canManage = false,
  filters = {},
}: {
  items?: DocumentRow[];
  canManage?: boolean;
  filters?: Partial<DocumentListFilters>;
} = {}) {
  renderInApp(
    <DocumentsTable
      result={{
        items,
        totalItems: items.length,
        totalPages: 1,
        currentPage: 1,
        pageSize: 50,
      }}
      filters={{
        page: 1,
        pageSize: 50,
        sortBy: "date",
        sortDir: "desc",
        search: undefined,
        kind: undefined,
        ...filters,
      }}
      customer="Acme"
      canManage={canManage}
    />,
  );
  return userEvent.setup();
}

beforeEach(() => {
  deleteDocumentCommand.mockResolvedValue({ success: true });
});

describe("the table of a customer", () => {
  it("has a download link in each row and no delete button", () => {
    renderTable();

    expect(
      screen.getByRole("link", { name: "Download offer.pdf" }),
    ).toHaveAttribute(
      "href",
      "/api/uploads/0190a000-0000-7000-8000-00000000f001",
    );
    expect(
      screen.getByRole("link", { name: "Download invoice.pdf" }),
    ).toHaveAttribute(
      "href",
      "/api/uploads/0190a000-0000-7000-8000-00000000f002",
    );
    expect(
      screen.queryByRole("button", { name: /delete/i }),
    ).not.toBeInTheDocument();
  });
});

describe("the table of the company", () => {
  it("deletes a document only after the confirmation", async () => {
    const user = renderTable({ canManage: true });
    expect(
      screen.getByRole("button", { name: "Delete Invoice 7" }),
    ).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Delete Offer 1" }));
    const question = await screen.findByRole("alertdialog");
    expect(question).toHaveTextContent("Offer 1");
    expect(deleteDocumentCommand).not.toHaveBeenCalled();
    await user.click(within(question).getByRole("button", { name: "Delete" }));

    await waitFor(() =>
      expect(deleteDocumentCommand.mock.calls).toEqual([
        [{ id: "0190a000-0000-7000-8000-00000000d001" }],
      ]),
    );
  });

  it("deletes nothing after Cancel", async () => {
    const user = renderTable({ canManage: true });

    await user.click(screen.getByRole("button", { name: "Delete Offer 1" }));
    const question = await screen.findByRole("alertdialog");
    await user.click(within(question).getByRole("button", { name: "Cancel" }));

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(deleteDocumentCommand).not.toHaveBeenCalled();
  });
});

describe("the table without rows", () => {
  it("says that there are no documents yet", () => {
    renderTable({ items: [] });

    expect(screen.getByText("No documents yet")).toBeVisible();
  });

  it.each([{ search: "logo" }, { kind: "ORDER" as const }])(
    "does not say so with the filter %j",
    (filters) => {
      renderTable({ items: [], filters });

      expect(screen.queryByText("No documents yet")).not.toBeInTheDocument();
    },
  );
});
