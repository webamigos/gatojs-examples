import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock(
  "@/i18n/routing",
  async () => (await import("./documents-ui-fixture")).routing,
);

import type { DocumentRow } from "../../contracts/document.types";
import { LatestDocuments } from "../latest-documents";
import { renderInApp } from "./documents-ui-fixture";

const DELIVERY_NOTE: DocumentRow = {
  id: "0190a000-0000-7000-8000-00000000d001",
  title: "Delivery 12",
  kind: "DELIVERY_NOTE",
  date: "2027-01-20",
  addedBy: "anna",
  fileName: "wz-12.pdf",
  fileUrl: "/api/uploads/0190a000-0000-7000-8000-00000000f001",
};

const SEVEN_DOCUMENTS: DocumentRow[] = [
  { ...DELIVERY_NOTE, id: "d7", title: "Mast drawing", date: "2027-01-27" },
  { ...DELIVERY_NOTE, id: "d6", title: "Annex", date: "2027-01-26" },
  { ...DELIVERY_NOTE, id: "d5", title: "Zinc offer", date: "2027-01-25" },
  { ...DELIVERY_NOTE, id: "d4", title: "Cable order", date: "2027-01-24" },
  { ...DELIVERY_NOTE, id: "d3", title: "Paint invoice", date: "2027-01-23" },
  { ...DELIVERY_NOTE, id: "d2", title: "Sixth document", date: "2027-01-22" },
  { ...DELIVERY_NOTE, id: "d1", title: "Seventh document", date: "2027-01-21" },
];

function renderLatest(documents: DocumentRow[]) {
  renderInApp(<LatestDocuments documents={documents} />);
}

describe("the latest documents on the dashboard", () => {
  it("shows the first five of seven documents in the given order", () => {
    renderLatest(SEVEN_DOCUMENTS);

    expect(
      screen.getByRole("heading", { name: "Latest documents" }),
    ).toBeVisible();
    expect(
      screen
        .getAllByRole("link")
        .map((link) => link.textContent)
        .filter((text) => text !== "All documents"),
    ).toEqual([
      "Mast drawing",
      "Annex",
      "Zinc offer",
      "Cable order",
      "Paint invoice",
    ]);
    expect(screen.queryByText("Sixth document")).not.toBeInTheDocument();
    expect(screen.queryByText("Seventh document")).not.toBeInTheDocument();
  });

  it("links the title to the file and shows the kind and the date", () => {
    renderLatest([DELIVERY_NOTE]);

    const link = screen.getByRole("link", { name: "Delivery 12" });
    expect(link).toHaveAttribute(
      "href",
      "/api/uploads/0190a000-0000-7000-8000-00000000f001",
    );
    expect(screen.getByText(/Delivery note/)).toBeVisible();
    expect(screen.getByText(/Jan 20, 2027/)).toBeVisible();
    expect(screen.queryByText("No documents yet")).not.toBeInTheDocument();
  });

  it("leads to all documents when there are documents", () => {
    renderLatest([DELIVERY_NOTE]);

    expect(screen.getByRole("link", { name: "All documents" })).toHaveAttribute(
      "href",
      "/documents",
    );
  });

  it("says that there are no documents and still leads to the list", () => {
    renderLatest([]);

    expect(screen.getByText("No documents yet")).toBeVisible();
    expect(screen.getByRole("link", { name: "All documents" })).toHaveAttribute(
      "href",
      "/documents",
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
});
