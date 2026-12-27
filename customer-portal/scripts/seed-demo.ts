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
  const { ACME_DOCUMENTS, createDemoDocuments, GLOBEX_DOCUMENTS } =
    await import("./lib/demo-documents");
  const { prisma } = await import("@/shared/lib/prisma");

  try {
    const { organizationId: acme } = await createDemoAdmin("Acme");
    const globex = await createDemoOrganization("Globex", "globex");
    const anna = { email: "anna@example.com", name: "Anna, Brightline" };
    const basia = { email: "basia@example.com", name: "Basia, Brightline" };
    const annaId = await createDemoMember(acme, { ...anna, role: "admin" });
    await createDemoMember(globex, { ...anna, role: "admin" });
    const basiaId = await createDemoMember(globex, { ...basia, role: "admin" });
    const carolId = await createDemoMember(acme, {
      email: "carol@example.com",
      name: "Carol, Acme",
      role: "member",
    });
    const danId = await createDemoMember(globex, {
      email: "dan@example.com",
      name: "Dan, Globex",
      role: "member",
    });
    await createDemoDocuments({
      organizationId: acme,
      name: "Acme",
      staffId: annaId,
      customerId: carolId,
      documents: ACME_DOCUMENTS,
    });
    await createDemoDocuments({
      organizationId: globex,
      name: "Globex",
      staffId: basiaId,
      customerId: danId,
      documents: GLOBEX_DOCUMENTS,
    });

    const company = { organizationId: acme, userId: annaId };
    await createDemoEndpoint(company);
    const apiKey = await createDemoApiKey(company);

    console.log(`Sign in with one of these accounts (local only):

  anna@example.com    works at Brightline, serves Acme and Globex
  basia@example.com   works at Brightline, serves only Globex
  carol@example.com   works at the customer Acme, sees only documents of Acme
  dan@example.com     works at the customer Globex, sees only documents of Globex
  ${DEMO_ADMIN_EMAIL}   manages all users and creates new customers

  Password of all five: ${DEMO_PASSWORD}`);
    if (apiKey !== null) {
      console.log(`
API key of Acme for an ERP (shown only now):

  curl -H "Authorization: Bearer ${apiKey}" ${process.env.APP_URL}/api/v1/documents`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
