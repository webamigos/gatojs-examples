import { describe, expect, it } from "vitest";
import { missingWorkflowMessages } from "@/features/workflows/testing";
import en from "../i18n/en.json";
import { requestWorkflow } from "../request-workflow";

describe("the workflow of requests", () => {
  it("has a text for every status and transition", () => {
    expect(missingWorkflowMessages(requestWorkflow, en)).toEqual([]);
  });
});
