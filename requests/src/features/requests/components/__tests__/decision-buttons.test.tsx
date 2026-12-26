import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import coreMessages from "@/app/messages/en.json";
import { TestIntlProvider } from "@/test/intl";
import requestsMessages from "../../i18n/en.json";

const { decide, refresh, toastError } = vi.hoisted(() => ({
  decide: vi.fn(),
  refresh: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("../../services/commands/decide-request-command", () => ({
  decideRequestCommand: decide,
}));
vi.mock("@/i18n/routing", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: toastError } }));

import { DecisionButtons } from "../decision-buttons";

function renderButtons() {
  render(
    <TestIntlProvider
      locale="en"
      messages={{ ...coreMessages, requests: requestsMessages }}
    >
      <DecisionButtons requestId="request-1" number="PR/1/01/2027" />
    </TestIntlProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("DecisionButtons", () => {
  it.each([
    ["Approve PR/1/01/2027", "APPROVED"],
    ["Reject PR/1/01/2027", "REJECTED"],
  ])("%s sends %s and refreshes the list", async (name, decision) => {
    decide.mockResolvedValue({ success: true });
    renderButtons();

    fireEvent.click(screen.getByRole("button", { name }));

    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(decide.mock.calls[0]?.[0]).toEqual({
      requestId: "request-1",
      decision,
    });
  });

  it("shows the reason when the request was already decided", async () => {
    decide.mockResolvedValue({
      success: false,
      error: "This request does not wait for a decision",
    });
    renderButtons();

    fireEvent.click(
      screen.getByRole("button", { name: "Approve PR/1/01/2027" }),
    );

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "This request does not wait for a decision",
      ),
    );
  });
});
