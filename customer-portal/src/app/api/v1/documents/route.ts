import { apiKeyRoute } from "@/features/api-keys/services/api-key-route";
import { documentWindowSchema } from "@/features/documents/contracts/document-list.schemas";
import { listDocumentsForApiKey } from "@/features/documents/services/documents-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = apiKeyRoute(
  {
    module: "documents",
    scope: "documents:read",
    operation: "documents.list",
  },
  async ({ context, request }) => {
    const window = documentWindowSchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    return window.success
      ? Response.json(await listDocumentsForApiKey(context, window.data))
      : Response.json({ error: "invalid_input" }, { status: 422 });
  },
);
