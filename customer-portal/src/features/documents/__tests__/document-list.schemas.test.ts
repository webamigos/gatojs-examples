import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";
import {
  documentWindowSchema,
  readDocumentListFilters,
} from "../contracts/document-list.schemas";

const KINDS = [
  undefined,
  "OFFER",
  "ORDER",
  "DELIVERY_NOTE",
  "INVOICE",
  "FROM_CUSTOMER",
];

describe("the filters of the list", () => {
  it("start with the newest date", () => {
    expect(readDocumentListFilters({})).toEqual({
      page: 1,
      pageSize: 50,
      sortBy: "date",
      sortDir: "desc",
      search: undefined,
      kind: undefined,
    });
  });

  it("read every value from the address", () => {
    expect(
      readDocumentListFilters({
        page: "2",
        pageSize: "25",
        sortBy: "title",
        sortDir: "desc",
        search: " offer ",
        kind: "FROM_CUSTOMER",
      }),
    ).toEqual({
      page: 2,
      pageSize: 25,
      sortBy: "title",
      sortDir: "desc",
      search: "offer",
      kind: "FROM_CUSTOMER",
    });
  });

  test.prop([
    fc.oneof(
      fc.anything(),
      fc.record({
        kind: fc.anything(),
        sortBy: fc.anything(),
        sortDir: fc.anything(),
      }),
    ),
  ])("never let an unknown kind or column through", (input) => {
    const filters = readDocumentListFilters(input);

    expect(KINDS).toContain(filters.kind);
    expect(["title", "date"]).toContain(filters.sortBy);
    expect(["asc", "desc"]).toContain(filters.sortDir);
  });
});

describe("the window of the API", () => {
  it("has 50 documents from the first one by default", () => {
    expect(documentWindowSchema.parse({})).toEqual({ limit: 50, offset: 0 });
  });

  it.each([
    [
      { limit: "1", offset: "0" },
      { limit: 1, offset: 0 },
    ],
    [
      { limit: "100", offset: "25" },
      { limit: 100, offset: 25 },
    ],
  ])("reads %j", (input, window) => {
    expect(documentWindowSchema.parse(input)).toEqual(window);
  });

  it.each([
    { limit: "0" },
    { limit: "101" },
    { limit: "abc" },
    { limit: "" },
    { limit: "1.5" },
    { offset: "-1" },
  ])("refuses %j", (input) => {
    expect(documentWindowSchema.safeParse(input).success).toBe(false);
  });
});
