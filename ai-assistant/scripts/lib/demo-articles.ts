import { prisma } from "@/shared/lib/prisma";

const demoArticles = [
  {
    title: "Holidays",
    body: "Everyone has 26 days of holiday a year. Ask your manager at least two weeks before a holiday longer than three days. You can move up to five unused days to the next year.",
  },
  {
    title: "Business travel",
    body: "Take a train for trips shorter than five hours. The company pays for second class and for a hotel up to EUR 120 a night. Send the receipts within seven days after the trip.",
  },
  {
    title: "Equipment for remote work",
    body: "You get a laptop, a monitor and a chair. Every three years you can ask for a new laptop. Report a broken device to Basia.",
  },
  {
    title: "First day at work",
    body: "Anna meets you at 9:00 at the reception. You get your laptop and your accounts, and at 12:00 the team has lunch together.",
  },
];

export async function createDemoArticles(
  organizationId: string,
): Promise<void> {
  const existing = await prisma.article.count({ where: { organizationId } });
  if (existing > 0) {
    return;
  }
  await prisma.article.createMany({
    data: demoArticles.map((article) => ({ ...article, organizationId })),
  });
}
