import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { shots } from "./shots.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const VIEWPORT = { width: 1440, height: 900 };
const THEMES = ["light", "dark"];
const DEMO_PASSWORD = "demo-password";
const SETTLE_MS = 500;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: "string" },
    only: { type: "string" },
  },
});
const [example] = positionals;

if (example === undefined || shots[example] === undefined) {
  console.error(
    `Usage: node scripts/screenshots/capture.mjs <example> [--url <app url>] [--only <shot>]\nExamples: ${Object.keys(shots).join(", ")}`,
  );
  process.exit(2);
}

const frontend = join(root, example, "frontend");
const folder = existsSync(frontend) ? frontend : join(root, example);
const outDir = join(folder, "docs/screenshots");
const requireFromExample = createRequire(join(folder, "package.json"));

function appUrl() {
  if (values.url !== undefined) {
    return values.url;
  }
  const run = join(root, ".run", `${example}.json`);
  if (existsSync(run)) {
    return JSON.parse(readFileSync(run, "utf8")).url;
  }
  throw new Error(
    `${example} does not run. Start it with "npm start ${example}" or pass --url.`,
  );
}

function loadSharp() {
  try {
    return requireFromExample("sharp");
  } catch {
    return null;
  }
}

async function signIn(context, baseUrl, email) {
  const response = await context.request.post("/api/auth/sign-in/email", {
    headers: { origin: baseUrl },
    data: { email, password: DEMO_PASSWORD },
  });
  if (!response.ok()) {
    throw new Error(`Sign-in of ${email} failed: ${response.status()}`);
  }
}

async function openContext(browser, baseUrl, theme, email) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    locale: "en-US",
    timezoneId: "Europe/Berlin",
    colorScheme: theme,
    baseURL: baseUrl,
  });
  await context.addInitScript((value) => {
    localStorage.setItem("theme", value);
  }, theme);
  if (email !== undefined) {
    await signIn(context, baseUrl, email);
  }
  return context;
}

const ACTIONS = {
  click: (page, { selector }) => page.locator(selector).first().click(),
  fill: (page, { selector, value }) => page.locator(selector).fill(value),
  press: (page, { value }) => page.keyboard.press(value),
  waitFor: (page, { selector }) =>
    page.locator(selector).first().waitFor({ state: "visible" }),
  wait: (page, { ms }) => page.waitForTimeout(ms),
  scrollTo: (page, { selector }) =>
    page.locator(selector).first().scrollIntoViewIfNeeded(),
  clickIfVisible: async (page, { selector }) => {
    const target = page.locator(selector).first();
    try {
      await target.waitFor({ state: "visible", timeout: 3000 });
    } catch {
      return;
    }
    await target.click();
    await target.waitFor({ state: "hidden" });
  },
};

async function capture(page, shot, theme, baseUrl) {
  await shot.prepare?.({ page, baseUrl });
  const url =
    typeof shot.url === "function" ? await shot.url({ baseUrl }) : shot.url;
  await page.goto(url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.evaluate((value) => {
    document.documentElement.classList.toggle("dark", value === "dark");
  }, theme);
  for (const action of shot.actions ?? []) {
    const run = ACTIONS[action.type];
    if (run === undefined) {
      throw new Error(`Unknown action ${action.type} in ${shot.name}`);
    }
    await run(page, action);
  }
  await page.mouse.move(0, VIEWPORT.height - 1);
  await page.waitForTimeout(SETTLE_MS);
  return page.screenshot({ fullPage: false });
}

async function save(sharp, image, file) {
  const optimised =
    sharp === null
      ? image
      : await sharp(image)
          .png({ palette: true, quality: 90, effort: 10, compressionLevel: 9 })
          .toBuffer();
  writeFileSync(file, optimised);
  console.log(
    `${relative(root, file)}  ${Math.round(optimised.length / 1024)} KB`,
  );
}

async function main() {
  const baseUrl = appUrl();
  const { chromium } = requireFromExample("@playwright/test");
  const sharp = loadSharp();
  if (sharp === null) {
    console.warn(
      "sharp is not installed in the example: images stay as they are.",
    );
  }
  const selected = shots[example].filter(
    (shot) => values.only === undefined || shot.name === values.only,
  );
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const theme of THEMES) {
      for (const shot of selected) {
        const context = await openContext(browser, baseUrl, theme, shot.user);
        const page = await context.newPage();
        const image = await capture(page, shot, theme, baseUrl);
        await save(sharp, image, join(outDir, `${shot.name}-${theme}.png`));
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
