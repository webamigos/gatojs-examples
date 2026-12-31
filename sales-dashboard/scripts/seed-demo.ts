/* eslint-disable no-console -- a command-line script: the console is its output */
import dotenv from "dotenv";

dotenv.config({ path: [".env.local", ".env"], quiet: true });

async function main(): Promise<void> {
  const {
    assertDemoAllowed,
    createDemoAdmin,
    createDemoMember,
    DEMO_ADMIN_EMAIL,
    DEMO_PASSWORD,
  } = await import("./lib/demo");
  assertDemoAllowed(process.env);
  const { createDemoSales } = await import("./lib/demo-sales");
  const { prisma } = await import("@/shared/lib/prisma");

  try {
    const { organizationId } = await createDemoAdmin(
      "Orlefen Home",
      "Marta Lindqvist",
    );
    await createDemoMember(organizationId, {
      email: "tomas@example.com",
      name: "Tomas Berger",
      role: "admin",
    });
    const ingridId = await createDemoMember(organizationId, {
      email: "ingrid@example.com",
      name: "Ingrid Solberg",
      role: "member",
    });
    const pavelId = await createDemoMember(organizationId, {
      email: "pavel@example.com",
      name: "Pavel Novotny",
      role: "member",
    });
    await createDemoSales(organizationId, {
      Harbour: ingridId,
      "Station Road": pavelId,
    });
    console.log(`Sign in with one of these accounts (local only):

  ${DEMO_ADMIN_EMAIL}   Marta Lindqvist, owner of Orlefen Home: sees every branch, manages users
  tomas@example.com   Tomas Berger, admin: sees every branch
  ingrid@example.com  Ingrid Solberg, member: manages the branch Harbour and sees only its sales
  pavel@example.com   Pavel Novotny, member: manages the branch Station Road and sees only its sales

  Password of all four: ${DEMO_PASSWORD}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
