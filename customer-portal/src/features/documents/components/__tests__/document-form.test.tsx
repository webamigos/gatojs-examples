import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UploadResponse } from "@/features/uploads/contracts/upload.types";

const { addDocumentCommand, sendDocumentCommand } = vi.hoisted(() => ({
  addDocumentCommand: vi.fn(),
  sendDocumentCommand: vi.fn(),
}));

vi.mock(
  "@/i18n/routing",
  async () => (await import("./documents-ui-fixture")).routing,
);
vi.mock("../../services/commands/add-document-command", () => ({
  addDocumentCommand,
}));
vi.mock("../../services/commands/send-document-command", () => ({
  sendDocumentCommand,
}));
vi.mock("@/features/uploads/components/file-upload", () => ({
  FileUpload: ({
    purpose,
    onUploaded,
  }: {
    purpose: string;
    onUploaded: (upload: UploadResponse) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onUploaded({
          id: "0190a000-0000-7000-8000-00000000f001",
          url: "/api/uploads/0190a000-0000-7000-8000-00000000f001",
          fileName: "offer.pdf",
          mimeType: "application/pdf",
          size: 30,
        })
      }
    >
      {`Upload as ${purpose}`}
    </button>
  ),
}));

import { DocumentForm } from "../document-form";
import { renderInApp } from "./documents-ui-fixture";

const UPLOAD_ID = "0190a000-0000-7000-8000-00000000f001";

function renderForm(mode: "add" | "send") {
  renderInApp(<DocumentForm mode={mode} customer="Acme" today="2027-01-20" />);
  return userEvent.setup();
}

function uploadButton(): HTMLElement {
  return screen.getByRole("button", { name: "Upload as customer-document" });
}

// WHY: BusyButton is off through aria-disabled, so that it keeps the focus.
function isOff(button: HTMLElement): boolean {
  return button.matches(':disabled, [aria-disabled="true"]');
}

beforeEach(() => {
  addDocumentCommand.mockResolvedValue({ success: true, data: { id: "1" } });
  sendDocumentCommand.mockResolvedValue({ success: true, data: { id: "1" } });
});

describe("the form of a customer", () => {
  it("has no kind and no date and sends the title and the file", async () => {
    const user = renderForm("send");

    expect(screen.queryByLabelText(/^Kind/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^Date/)).not.toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "Title" }), "Logo");
    await user.click(uploadButton());
    await user.click(screen.getByRole("button", { name: "Send file" }));

    await waitFor(() =>
      expect(sendDocumentCommand.mock.calls).toEqual([
        [{ title: "Logo", uploadId: UPLOAD_ID }],
      ]),
    );
    expect(addDocumentCommand).not.toHaveBeenCalled();
  });
});

describe("the form of the company", () => {
  it("starts with today and adds the chosen kind, date and file", async () => {
    const user = renderForm("add");

    expect(screen.getByLabelText(/^Date/)).toHaveValue("2027-01-20");
    await user.type(
      screen.getByRole("textbox", { name: "Title" }),
      "Invoice 7",
    );
    await user.click(screen.getByRole("combobox", { name: "Kind" }));
    await user.click(await screen.findByRole("option", { name: "Invoice" }));
    fireEvent.change(screen.getByLabelText(/^Date/), {
      target: { value: "2027-01-25" },
    });
    await user.click(uploadButton());
    await user.click(screen.getByRole("button", { name: "Add document" }));

    await waitFor(() =>
      expect(addDocumentCommand.mock.calls).toEqual([
        [
          {
            title: "Invoice 7",
            kind: "INVOICE",
            date: "2027-01-25",
            uploadId: UPLOAD_ID,
          },
        ],
      ]),
    );
    expect(sendDocumentCommand).not.toHaveBeenCalled();
  });
});

describe("the button of the form", () => {
  it("is off with a title and no file", async () => {
    const user = renderForm("add");
    const button = screen.getByRole("button", { name: "Add document" });

    expect(isOff(button)).toBe(true);
    await user.type(screen.getByRole("textbox", { name: "Title" }), "Offer 1");
    expect(isOff(button)).toBe(true);
    await user.click(uploadButton());
    expect(isOff(button)).toBe(false);
  });

  it("is off with a file and no title", async () => {
    const user = renderForm("send");
    const button = screen.getByRole("button", { name: "Send file" });

    await user.click(uploadButton());
    expect(isOff(button)).toBe(true);
    await user.type(screen.getByRole("textbox", { name: "Title" }), "Logo");
    expect(isOff(button)).toBe(false);
  });
});
