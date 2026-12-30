import { describe, expect, it, vi } from "vitest";

vi.mock("@/shared/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/shared/lib/auth", () => ({ auth: {} }));
vi.mock("../admin-create", () => ({ adminCreate: vi.fn() }));

import { assertLocal } from "../demo";

const LOCAL_DATABASE = "postgresql://postgres:postgres@localhost:5470/demo";

describe("assertLocal", () => {
  it.each(["localhost", "127.0.0.1", "[::1]"])(
    "allows a database on %s",
    (host) => {
      expect(() =>
        assertLocal({
          TARGET_ENV: "local",
          DATABASE_URL: `postgresql://postgres:postgres@${host}:5432/demo`,
        }),
      ).not.toThrow();
    },
  );

  it.each(["production", "staging", "ci", undefined])(
    "refuses TARGET_ENV=%s",
    (TARGET_ENV) => {
      expect(() =>
        assertLocal({ TARGET_ENV, DATABASE_URL: LOCAL_DATABASE }),
      ).toThrow("Demo data is only for TARGET_ENV=local");
    },
  );

  it.each([
    "postgresql://postgres:postgres@db.example.com:5432/demo",
    "postgresql://localhost:postgres@db.example.com:5432/demo",
    "not a url",
    undefined,
  ])("refuses the database %s", (DATABASE_URL) => {
    expect(() => assertLocal({ TARGET_ENV: "local", DATABASE_URL })).toThrow(
      "Demo data is only for a database on localhost",
    );
  });
});
