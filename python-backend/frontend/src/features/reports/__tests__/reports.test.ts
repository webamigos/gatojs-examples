import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OrgContext } from "@/shared/lib/auth/org-context";
import {
  fakeExternalService,
  type ServiceFake,
} from "@/shared/lib/external-services/testing";
import { createReportCommand } from "../services/commands/create-report-command";
import { listReportsQuery } from "../services/queries/list-reports-query";
import { reportsService } from "../services/reports-service";

const ACME = "0190a000-0000-7000-8000-000000000001";
const ANN = "0190a000-0000-7000-8000-000000000002";
const GLOBEX = "0190a000-0000-7000-8000-000000000003";
const REQUEST_ID = "0190a000-0000-7000-8000-00000000000b";

const { session } = vi.hoisted(() => ({
  session: { context: {} as OrgContext },
}));

vi.mock("@/shared/lib/auth/require-module-access", () => ({
  requireModuleAccess: async () => session.context,
  checkModuleAccess: async () => session.context,
}));
vi.mock("@/shared/lib/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () =>
    Object.assign((key: string) => key, { has: () => true }),
}));

function signIn(overrides: Partial<OrgContext> = {}): void {
  session.context = {
    userId: ANN,
    organizationId: ACME,
    orgRole: "member",
    memberRole: "member",
    userRole: "user",
    serviceMode: false,
    impersonatedBy: null,
    timezone: "Europe/Warsaw",
    ...overrides,
  };
}

let fake: ServiceFake;

beforeEach(() => {
  signIn();
  fake = fakeExternalService(reportsService);
});

afterEach(() => fake.restore());

describe("listReportsQuery", () => {
  it("asks for the reports of the signed-in organization only", async () => {
    fake.on("GET", "/v1/reports", ({ context }) => ({
      status: 200,
      json:
        context.organizationId === ACME ? [{ id: "r-1", title: "Sales" }] : [],
    }));

    expect(await listReportsQuery()).toEqual([{ id: "r-1", title: "Sales" }]);

    signIn({ organizationId: GLOBEX });
    expect(await listReportsQuery()).toEqual([]);
  });
});

describe("createReportCommand", () => {
  const input = { requestId: REQUEST_ID, title: "Costs" };

  it("sends the report with the key of the form", async () => {
    fake.on("POST", "/v1/reports", {
      status: 201,
      json: { id: "r-2", title: "Costs" },
    });

    expect(await createReportCommand(input)).toEqual({
      success: true,
      data: { id: "r-2", title: "Costs" },
    });
    expect(fake.calls).toHaveLength(1);
    expect(fake.calls[0]).toMatchObject({
      body: { title: "Costs" },
      idempotencyKey: REQUEST_ID,
      context: { organizationId: ACME, actor: { type: "user", userId: ANN } },
    });
  });

  it.each([
    [
      { status: 422, json: { error: { code: "quota-exceeded" } } },
      "reports.quota-exceeded",
    ],
    [{ failure: "timeout" }, "core.external-timeout"],
  ] as const)("answers %j with the code %s", async (answer, code) => {
    fake.on("POST", "/v1/reports", answer);

    expect(await createReportCommand(input)).toMatchObject({
      success: false,
      code,
    });
  });

  it("sends nothing in service mode without the confirmation", async () => {
    signIn({ serviceMode: true });

    expect(await createReportCommand(input)).toMatchObject({
      success: false,
      code: "core.service-mode-confirmation-required",
    });
    expect(fake.calls).toEqual([]);
  });
});
