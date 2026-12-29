import { describe, expect, it, vi } from "vitest";

vi.mock("@/shared/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/shared/lib/auth", () => ({ auth: {} }));
vi.mock("../admin-create", () => ({ adminCreate: vi.fn() }));

import { assertDemoAllowed } from "../demo";

const LOCAL_DATABASE = "postgresql://postgres:postgres@localhost:5470/demo";

describe("assertDemoAllowed", () => {
  it.each(["localhost", "127.0.0.1", "[::1]"])(
    "allows a database on %s",
    (host) => {
      expect(() =>
        assertDemoAllowed({
          TARGET_ENV: "local",
          DATABASE_URL: `postgresql://postgres:postgres@${host}:5432/demo`,
        }),
      ).not.toThrow();
    },
  );

  it.each(["test", "e2e", "ci", "staging"])(
    "allows TARGET_ENV=%s on a local database",
    (TARGET_ENV) => {
      expect(() =>
        assertDemoAllowed({ TARGET_ENV, DATABASE_URL: LOCAL_DATABASE }),
      ).not.toThrow();
    },
  );

  it("allows a missing TARGET_ENV in development", () => {
    expect(() =>
      assertDemoAllowed({
        NODE_ENV: "development",
        DATABASE_URL: LOCAL_DATABASE,
      }),
    ).not.toThrow();
  });

  it("refuses TARGET_ENV=production", () => {
    expect(() =>
      assertDemoAllowed({
        TARGET_ENV: "production",
        DATABASE_URL: LOCAL_DATABASE,
      }),
    ).toThrow("seeding is not allowed in TARGET_ENV=production");
  });

  it("refuses a missing TARGET_ENV with NODE_ENV=production", () => {
    expect(() =>
      assertDemoAllowed({
        NODE_ENV: "production",
        DATABASE_URL: LOCAL_DATABASE,
      }),
    ).toThrow("seeding is not allowed in TARGET_ENV=production");
  });

  it("refuses an unknown TARGET_ENV", () => {
    expect(() =>
      assertDemoAllowed({ TARGET_ENV: "prod", DATABASE_URL: LOCAL_DATABASE }),
    ).toThrow(
      "TARGET_ENV: must be one of local, test, e2e, ci, staging, production",
    );
  });

  it("refuses production before it looks at the database", () => {
    expect(() =>
      assertDemoAllowed({
        TARGET_ENV: "production",
        DATABASE_URL: "postgresql://postgres:postgres@db.example.com:5432/demo",
      }),
    ).toThrow("seeding is not allowed in TARGET_ENV=production");
  });

  it.each([
    "postgresql://postgres:postgres@db.example.com:5432/demo",
    "postgresql://localhost:postgres@db.example.com:5432/demo",
    "not a url",
    undefined,
  ])("refuses the database %s", (DATABASE_URL) => {
    expect(() =>
      assertDemoAllowed({ TARGET_ENV: "local", DATABASE_URL }),
    ).toThrow("Demo data is only for a database on localhost");
  });
});
