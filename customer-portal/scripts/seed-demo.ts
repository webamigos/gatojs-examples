/* eslint-disable no-console -- a command-line script: the console is its output */
import dotenv from "dotenv";

dotenv.config({ path: [".env.local", ".env"], quiet: true });

async function main(): Promise<void> {
  const {
    assertLocal,
    createDemoAdmin,
    createDemoMember,
    createDemoOrganization,
    DEMO_ADMIN_EMAIL,
    DEMO_PASSWORD,
  } = await import("./lib/demo");
  assertLocal(process.env);
  const { createDemoApiKey, createDemoEndpoint } =
    await import("./lib/demo-integrations");
  const { prisma } = await import("@/shared/lib/prisma");

  try {
    const { organizationId: acme } = await createDemoAdmin("Acme");
    const globex = await createDemoOrganization("Globex", "globex");
    const anna = { email: "anna@example.com", name: "Anna" };
    const basia = { email: "basia@example.com", name: "Basia" };
    const annaId = await createDemoMember(acme, { ...anna, role: "owner" });
    await createDemoMember(globex, { ...anna, role: "member" });
    await createDemoMember(globex, { ...basia, role: "owner" });

    const owner = { organizationId: acme, userId: annaId };
    await createDemoEndpoint(owner);
    const apiKey = await createDemoApiKey(owner);

    console.log(`Sign in with one of these accounts (local only):

  ${DEMO_ADMIN_EMAIL}   manages all users and organizations
  anna@example.com    owner of Acme, member of Globex
  basia@example.com   owner of Globex

  Password of all three: ${DEMO_PASSWORD}`);
    if (apiKey !== null) {
      console.log(`
API key of Acme (shown only now):

  curl -H "Authorization: Bearer ${apiKey}" ${process.env.APP_URL}/api/v1/organization`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
