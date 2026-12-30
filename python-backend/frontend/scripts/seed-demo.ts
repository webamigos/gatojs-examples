/* eslint-disable no-console -- a command-line script: the console is its output */
import dotenv from "dotenv";

dotenv.config({ path: [".env.local", ".env"], quiet: true });

async function main(): Promise<void> {
  const {
    assertLocal,
    createDemoAdmin,
    createDemoMember,
    DEMO_ADMIN_EMAIL,
    DEMO_PASSWORD,
  } = await import("./lib/demo");
  assertLocal(process.env);
  const { createDemoReports } = await import("./lib/demo-reports");
  const { prisma } = await import("@/shared/lib/prisma");

  try {
    const { organizationId, userId } = await createDemoAdmin("Acme");
    await createDemoMember(organizationId, {
      email: "anna@example.com",
      name: "Anna",
      role: "admin",
    });
    await createDemoMember(organizationId, {
      email: "basia@example.com",
      name: "Basia",
      role: "member",
    });
    await createDemoReports({
      organizationId,
      actorUserId: userId,
      serviceMode: false,
    });
    console.log(`Sign in with one of these accounts (local only):

  ${DEMO_ADMIN_EMAIL}   manages all users and organizations
  anna@example.com    admin of Acme
  basia@example.com   member of Acme

  Password of all three: ${DEMO_PASSWORD}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
