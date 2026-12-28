import { createHash, randomBytes } from "node:crypto";

const AI_APP_NAME = "Claude Code";
const REDIRECT_URI = "http://localhost:33418/callback";
const SCOPE = "mcp:read offline_access";

async function registerAiApp(baseUrl) {
  const response = await fetch(`${baseUrl}/api/auth/oauth2/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      client_name: AI_APP_NAME,
      redirect_uris: [REDIRECT_URI],
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      scope: SCOPE,
    }),
  });
  if (!response.ok) {
    throw new Error(`Registering the AI app failed: ${response.status}`);
  }
  const { client_id: clientId } = await response.json();
  return clientId;
}

function authorizeUrl(baseUrl, clientId) {
  const verifier = randomBytes(32).toString("base64url");
  const url = new URL(`${baseUrl}/api/auth/oauth2/authorize`);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    scope: SCOPE,
    state: randomBytes(8).toString("hex"),
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    resource: `${baseUrl}/api/mcp`,
  }).toString();
  return url.toString();
}

let pendingClient = null;

export async function consentUrl({ baseUrl }) {
  pendingClient ??= await registerAiApp(baseUrl);
  return authorizeUrl(baseUrl, pendingClient);
}

export async function connectAiAppOnce({ page, baseUrl }) {
  await page.goto("/account", { waitUntil: "load" });
  if ((await page.getByText(AI_APP_NAME).count()) > 0) {
    return;
  }
  const clientId = await registerAiApp(baseUrl);
  await page.route(`${REDIRECT_URI}**`, (route) =>
    route.fulfill({ contentType: "text/plain", body: "connected" }),
  );
  await page.goto(authorizeUrl(baseUrl, clientId), { waitUntil: "load" });
  await page.getByRole("button", { name: "Allow" }).click();
  await page.waitForURL(`${REDIRECT_URI}**`);
}
