import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SendResult } from "@/features/uploads/components/send-file";

const { addDocumentCommand, sendDocumentCommand, sendFile } = vi.hoisted(
  () => ({
    addDocumentCommand: vi.fn(),
    sendDocumentCommand: vi.fn(),
    sendFile: vi.fn(),
  }),
);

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
vi.mock("@/features/uploads/components/send-file", () => ({ sendFile }));

import { DocumentForm } from "../document-form";
import { renderInApp } from "./documents-ui-fixture";

const STORED_A: SendResult = {
  type: "answered",
  status: 201,
  body: {
    id: "0190a000-0000-7000-8000-00000000f00a",
    url: "/api/uploads/0190a000-0000-7000-8000-00000000f00a",
    fileName: "a.pdf",
    mimeType: "application/pdf",
    size: 30,
  },
  afterMs: 10,
};

const STORED_B: SendResult = {
  type: "answered",
  status: 201,
  body: {
    id: "0190a000-0000-7000-8000-00000000f00b",
    url: "/api/uploads/0190a000-0000-7000-8000-00000000f00b",
    fileName: "b.pdf",
    mimeType: "application/pdf",
    size: 40,
  },
  afterMs: 10,
};

const REFUSED: SendResult = {
  type: "answered",
  status: 415,
  body: { error: "unsupported_type" },
  afterMs: 10,
};

let answers: ((result: SendResult) => void)[];

beforeEach(() => {
  answers = [];
  sendFile.mockImplementation(() => ({
    result: new Promise<SendResult>((resolve) => {
      answers.push(resolve);
    }),
    cancel: () => undefined,
  }));
  addDocumentCommand.mockResolvedValue({ success: true, data: { id: "1" } });
  sendDocumentCommand.mockResolvedValue({ success: true, data: { id: "1" } });
});

function pdf(name: string): File {
  return new File(["%PDF-1.7"], name, { type: "application/pdf" });
}

function submitButton(): HTMLElement {
  return screen.getByRole("button", { name: "Send file" });
}

// WHY: BusyButton is off through aria-disabled, so that it keeps the focus.
function isOff(button: HTMLElement): boolean {
  return button.matches(':disabled, [aria-disabled="true"]');
}

async function answer(position: number, result: SendResult) {
  await act(async () => answers[position]!(result));
}

async function pickBAfterUploadedA() {
  const user = userEvent.setup();
  renderInApp(<DocumentForm mode="send" customer="Acme" today="2027-01-20" />);
  await user.type(screen.getByRole("textbox", { name: "Title" }), "Logo");
  await user.upload(screen.getByLabelText("Choose a file"), pdf("a.pdf"));
  await waitFor(() => expect(answers).toHaveLength(1));
  await answer(0, STORED_A);
  expect(await screen.findByText(/a\.pdf/)).toBeVisible();
  expect(isOff(submitButton())).toBe(false);

  await user.upload(screen.getByLabelText("Choose a file"), pdf("b.pdf"));
  await waitFor(() => expect(answers).toHaveLength(2));
  return user;
}

describe("the form when the person picks another file", () => {
  it("cannot be sent while the second file uploads", async () => {
    const user = await pickBAfterUploadedA();

    expect(isOff(submitButton())).toBe(true);
    await user.click(submitButton());
    expect(sendDocumentCommand).not.toHaveBeenCalled();
  });

  it("cannot be sent after the second file was refused", async () => {
    const user = await pickBAfterUploadedA();
    await answer(1, REFUSED);

    expect(await screen.findByText("Unsupported file type")).toBeVisible();
    expect(isOff(submitButton())).toBe(true);
    await user.click(submitButton());
    await user.type(screen.getByRole("textbox", { name: "Title" }), "{Enter}");
    expect(sendDocumentCommand).not.toHaveBeenCalled();
    expect(addDocumentCommand).not.toHaveBeenCalled();
  });

  it("waits for the second file and sends its id", async () => {
    const user = await pickBAfterUploadedA();
    expect(isOff(submitButton())).toBe(true);
    await answer(1, STORED_B);

    await waitFor(() => expect(isOff(submitButton())).toBe(false));
    await user.click(submitButton());
    await waitFor(() =>
      expect(sendDocumentCommand.mock.calls).toEqual([
        [{ title: "Logo", uploadId: "0190a000-0000-7000-8000-00000000f00b" }],
      ]),
    );
  });
});
