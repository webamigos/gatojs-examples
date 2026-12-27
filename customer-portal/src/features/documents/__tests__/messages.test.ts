import { describe, expect, it } from "vitest";
import german from "../i18n/de.json";
import english from "../i18n/en.json";
import polish from "../i18n/pl.json";

function keysOf(messages: object, prefix = ""): string[] {
  return Object.entries(messages)
    .flatMap(([key, value]) =>
      typeof value === "object"
        ? keysOf(value as object, `${prefix}${key}.`)
        : [`${prefix}${key}`],
    )
    .sort();
}

describe("the texts of the documents", () => {
  it.each([
    ["Polish", polish],
    ["German", german],
  ])("have the same keys in %s as in English", (_language, messages) => {
    expect(keysOf(messages)).toEqual(keysOf(english));
  });
});
