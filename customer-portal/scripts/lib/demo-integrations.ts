import { apiKeyPepper } from "@/features/api-keys/services/api-key-pepper";
import {
  generateApiKey,
  hashApiKey,
} from "@/features/api-keys/services/api-key-secret";
import { sealSecret } from "@/features/webhooks/services/endpoint-secret";
import { trackAudit } from "@/shared/lib/audit";
import { prisma } from "@/shared/lib/prisma";
import { createWebhookSecret } from "@/shared/lib/signing";

const KEY_NAME = "ERP";
const ENDPOINT_DESCRIPTION = "ERP: enter your own address, then enable";

type Owner = { organizationId: string; userId: string };

export async function createDemoApiKey({
  organizationId,
  userId,
}: Owner): Promise<string | null> {
  const existing = await prisma.apiKey.findFirst({
    where: { organizationId, name: KEY_NAME },
    select: { id: true },
  });
  if (existing !== null) {
    return null;
  }
  const { plaintext, displayPrefix } = generateApiKey();
  const scopes = ["organization:read", "documents:read"];
  const { id } = await prisma.apiKey.create({
    data: {
      organizationId,
      createdById: userId,
      name: KEY_NAME,
      displayPrefix,
      hashedKey: hashApiKey(plaintext, apiKeyPepper()),
      scopes,
    },
    select: { id: true },
  });
  await trackAudit({
    organizationId,
    actorUserId: userId,
    action: "api_key.created",
    entityType: "api_key",
    entityId: id,
    newData: { name: KEY_NAME, scopes, displayPrefix },
  });
  return plaintext;
}

export async function createDemoEndpoint({
  organizationId,
  userId,
}: Owner): Promise<void> {
  const existing = await prisma.webhookEndpoint.findFirst({
    where: { organizationId, description: ENDPOINT_DESCRIPTION },
    select: { id: true },
  });
  if (existing !== null) {
    return;
  }
  const events = ["documents.added", "documents.deleted"];
  const { id } = await prisma.webhookEndpoint.create({
    data: {
      organizationId,
      createdById: userId,
      url: "https://erp.example.com/webhooks/documents",
      description: ENDPOINT_DESCRIPTION,
      events,
      secretCiphertext: await sealSecret(organizationId, createWebhookSecret()),
      enabled: false,
      disabledReason: "manual",
      disabledAt: new Date(),
    },
    select: { id: true },
  });
  await trackAudit({
    organizationId,
    actorUserId: userId,
    action: "webhook.endpoint_created",
    entityType: "webhook_endpoint",
    entityId: id,
    newData: { host: "erp.example.com", events },
  });
}
