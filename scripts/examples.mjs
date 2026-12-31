import { spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import {
  closeSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { connect, createServer } from "node:net";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const runDirectory = join(root, ".run");
const FIRST_APP_PORT = 3000;
const FIRST_WORKER_PORT = 3100;
const FIRST_SERVICE_PORT = 4100;
const START_TIMEOUT_MS = 5 * 60_000;
const STOP_TIMEOUT_MS = 20_000;
const PORT_LINES =
  /^(COMPOSE_PROJECT_NAME|DB_PORT|MAILPIT_UI_PORT|MAILPIT_SMTP_PORT|REDIS_PORT|MINIO_PORT|MINIO_CONSOLE_PORT)=.*\n?/gm;

class ExampleError extends Error {
  name = "ExampleError";
}

function listExamples() {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => existsSync(join(folderOf(name), ".gato/state.json")))
    .sort();
}

function folderOf(name) {
  const frontend = join(root, name, "frontend");
  return existsSync(frontend) ? frontend : join(root, name);
}

function backendOf(name) {
  const backend = join(root, name, "backend");
  return existsSync(backend) ? backend : null;
}

function runFile(name) {
  return join(runDirectory, `${name}.json`);
}

function logFile(name) {
  return join(runDirectory, `${name}.log`);
}

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}

function commandOf(pid) {
  return spawnSync("ps", ["-p", String(pid), "-o", "command="], {
    encoding: "utf8",
  }).stdout;
}

function isOurs(pid) {
  // WHY: after a restart of the computer the same number can belong to another program.
  return (
    isAlive(pid) && /examples\.mjs|dev:local|dev-local/.test(commandOf(pid))
  );
}

function readRun(name) {
  if (!existsSync(runFile(name))) {
    return null;
  }
  const run = JSON.parse(readFileSync(runFile(name), "utf8"));
  return isOurs(run.pid) || isOurs(run.appPid) ? run : null;
}

function runToExit(command, args, cwd, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      stdio: "inherit",
      ...options,
      env: { ...process.env, HUSKY: "0", ...options.env },
    });
    child.once("error", () => resolve(1));
    child.once("exit", (code) => resolve(code ?? 1));
  });
}

function checkRequirements(name) {
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 12)) {
    throw new ExampleError(
      `Node 22.12 or newer is needed. This is Node ${process.versions.node}.`,
    );
  }
  const docker = spawnSync("docker", ["info"], { stdio: "ignore" });
  if (docker.error?.code === "ENOENT") {
    throw new ExampleError(
      "Docker is not installed. See https://docs.docker.com/get-started/get-docker/",
    );
  }
  if (docker.status !== 0) {
    throw new ExampleError(
      "Docker is not running. Start it and run the command again.",
    );
  }
  if (
    backendOf(name) !== null &&
    spawnSync("uv", ["--version"]).error !== undefined
  ) {
    throw new ExampleError(
      "This example has a Python service and needs uv. See https://docs.astral.sh/uv/getting-started/installation/",
    );
  }
}

async function install(name) {
  const folder = folderOf(name);
  const marker = join(folder, "node_modules/.installed-lock");
  const lock = createHash("sha256")
    .update(readFileSync(join(folder, "package-lock.json")))
    .digest("hex");
  if (existsSync(marker) && readFileSync(marker, "utf8") === lock) {
    return;
  }
  console.log("Installing packages (only the first time)…");
  const code = await runToExit(
    "npm",
    ["ci", "--no-audit", "--no-fund", "--loglevel=error"],
    folder,
  );
  if (code !== 0) {
    throw new ExampleError("npm ci failed. See its output above.");
  }
  writeFileSync(marker, lock);
}

function listens(port, host) {
  return new Promise((resolve) => {
    const socket = connect({ port, host });
    socket.setTimeout(500);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    for (const event of ["error", "timeout"]) {
      socket.once(event, () => {
        socket.destroy();
        resolve(false);
      });
    }
  });
}

function canBind(port) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(false));
    server.listen(port, () => server.close(() => resolve(true)));
  });
}

async function freePort(first) {
  for (let port = first; port < first + 500; port += 1) {
    const busy =
      (await listens(port, "127.0.0.1")) || (await listens(port, "::1"));
    if (!busy && (await canBind(port))) {
      return port;
    }
  }
  throw new ExampleError(`No free port from ${first}.`);
}

function readEnvValue(text, key) {
  return text.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1];
}

function setEnvValue(text, key, value) {
  const line = new RegExp(`^#? ?${key}=.*$`, "m");
  return line.test(text)
    ? text.replace(line, `${key}=${value}`)
    : `${text.trimEnd()}\n${key}=${value}\n`;
}

function writeBackendEnv(name) {
  const backend = backendOf(name);
  if (backend !== null && !existsSync(join(backend, ".env"))) {
    copyFileSync(join(backend, ".env.example"), join(backend, ".env"));
  }
}

async function writeEnv(name) {
  const file = join(folderOf(name), ".env");
  const isNew = !existsSync(file);
  let text = readFileSync(
    isNew ? join(folderOf(name), ".env.example") : file,
    "utf8",
  );
  if (isNew) {
    text = setEnvValue(
      text,
      "BETTER_AUTH_SECRET",
      randomBytes(32).toString("base64url"),
    );
  }
  // WHY: without these lines dev:local looks for free ports again, so a port
  // that another program took since the last start does not stop the example.
  text = text.replace(PORT_LINES, "");
  const port = await freePort(FIRST_APP_PORT);
  const url = `http://localhost:${port}`;
  text = setEnvValue(text, "PORT", String(port));
  text = setEnvValue(text, "APP_URL", url);
  if (readEnvValue(text, "JOBS_WORKER_PORT") !== undefined) {
    const workerPort = await freePort(FIRST_WORKER_PORT);
    text = setEnvValue(text, "JOBS_WORKER_PORT", String(workerPort));
  }
  const serviceUrl = text.match(/^([A-Z_]+_SERVICE_URL)=/m)?.[1];
  if (serviceUrl !== undefined) {
    // WHY: dev:local gives the service this same port, but tells it only to the app. The demo data needs it too.
    const servicePort = await freePort(FIRST_SERVICE_PORT);
    text = setEnvValue(text, serviceUrl, `http://localhost:${servicePort}`);
  }
  writeFileSync(file, text);
  return url;
}

function childEnv() {
  // WHY: a PORT or DATABASE_URL set in the shell would win over the .env file of the example.
  const env = { ...process.env, HUSKY: "0", NEXT_TELEMETRY_DISABLED: "1" };
  for (const key of [
    "PORT",
    "APP_URL",
    "DATABASE_URL",
    "TARGET_ENV",
    "NODE_ENV",
    "COMPOSE_PROJECT_NAME",
    "REDIS_URL",
    "SMTP_URL",
  ]) {
    delete env[key];
  }
  return env;
}

function startApp(name) {
  const log = openSync(logFile(name), "w");
  // WHY: its own process group keeps the terminal's Ctrl+C away from it, so this script stops it once and in order.
  const child = spawn("npm", ["run", "dev:local"], {
    cwd: folderOf(name),
    detached: true,
    stdio: ["ignore", log, log],
    env: childEnv(),
  });
  closeSync(log);
  return child;
}

async function answers(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    return response.ok;
  } catch {
    return false;
  }
}

function lastLines(name) {
  return readFileSync(logFile(name), "utf8").split("\n").slice(-40).join("\n");
}

async function waitForApp(name, url, child, stopped) {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (!(await answers(`${url}/api/healthcheck`))) {
    if (stopped.aborted) {
      return;
    }
    if (child.exitCode !== null || Date.now() > deadline) {
      throw new ExampleError(
        `${lastLines(name)}\n\nThe app did not start. Full log: ${logFile(name)}`,
      );
    }
    await sleep(500);
  }
  await answers(`${url}/sign-in`);
}

function signalGroup(pid, signal) {
  try {
    process.kill(-pid, signal);
  } catch (error) {
    if (error.code !== "ESRCH") {
      throw error;
    }
  }
}

async function waitUntilDead(pid) {
  const deadline = Date.now() + STOP_TIMEOUT_MS;
  while (isAlive(pid) && Date.now() < deadline) {
    await sleep(100);
  }
}

async function stopApp(pid) {
  if (!isAlive(pid)) {
    return;
  }
  signalGroup(pid, "SIGTERM");
  await waitUntilDead(pid);
  signalGroup(pid, "SIGKILL");
}

function devLocal(name, ...args) {
  return runToExit(
    "npm",
    ["run", "--silent", "dev:local", "--", ...args],
    folderOf(name),
    {
      env: { ...childEnv(), COMPOSE_PROGRESS: "quiet" },
      stdio: ["ignore", "ignore", "inherit"],
      detached: true,
    },
  );
}

async function stopContainers(name) {
  if (
    !existsSync(join(folderOf(name), ".env")) ||
    !existsSync(join(folderOf(name), "node_modules"))
  ) {
    return;
  }
  if ((await devLocal(name, "--down")) !== 0) {
    throw new ExampleError(`Could not stop the containers of ${name}.`);
  }
}

async function start(name) {
  const running = readRun(name);
  if (running !== null) {
    console.log(`${name} already runs at ${running.url}`);
    return 0;
  }
  checkRequirements(name);
  mkdirSync(runDirectory, { recursive: true });
  await install(name);
  writeBackendEnv(name);
  const url = await writeEnv(name);

  const stop = new AbortController();
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
    process.on(signal, () => stop.abort());
  }
  const stopRequested = new Promise((resolve) =>
    stop.signal.addEventListener("abort", () => resolve("stopped")),
  );

  console.log("Starting the database and the app…");
  const child = startApp(name);
  const exited = new Promise((resolve) =>
    child.once("exit", () => resolve("exited")),
  );
  writeFileSync(
    runFile(name),
    JSON.stringify({ pid: process.pid, appPid: child.pid, url }),
  );
  let code = 0;
  try {
    await waitForApp(name, url, child, stop.signal);
    if (!stop.signal.aborted) {
      console.log("Adding the accounts and the demo data…\n");
      const seeded = await runToExit(
        "npm",
        ["run", "--silent", "seed:demo"],
        folderOf(name),
        { env: childEnv(), stdio: ["ignore", "inherit", "inherit"] },
      );
      if (seeded !== 0 && !stop.signal.aborted) {
        throw new ExampleError("The demo data could not be added.");
      }
    }
    if (!stop.signal.aborted) {
      const env = readFileSync(join(folderOf(name), ".env"), "utf8");
      console.log(`
App:   ${url}
Mails: http://localhost:${readEnvValue(env, "MAILPIT_UI_PORT")}
Log:   ${logFile(name)}

Press Ctrl+C to stop. The data stays; "npm run reset ${name}" deletes it.`);
      if ((await Promise.race([stopRequested, exited])) === "exited") {
        throw new ExampleError(`${lastLines(name)}\n\nThe app stopped.`);
      }
    }
  } catch (error) {
    code = 1;
    console.error(error instanceof ExampleError ? error.message : error);
  }
  console.log(`\nStopping ${name}…`);
  await stopApp(child.pid);
  await stopContainers(name);
  rmSync(runFile(name), { force: true });
  console.log("Stopped.");
  return code;
}

async function stop(name) {
  const running = readRun(name);
  if (running !== null) {
    if (isOurs(running.pid)) {
      process.kill(running.pid, "SIGTERM");
      await waitUntilDead(running.pid);
      if (!existsSync(runFile(name))) {
        console.log(`${name} is stopped.`);
        return 0;
      }
    }
    if (isOurs(running.appPid)) {
      await stopApp(running.appPid);
    }
  }
  await stopContainers(name);
  rmSync(runFile(name), { force: true });
  console.log(`${name} is stopped.`);
  return 0;
}

function deleteVolumes(name) {
  const volumes = join(folderOf(name), "volumes");
  try {
    rmSync(volumes, { recursive: true, force: true });
  } catch (error) {
    if (error.code !== "EACCES" && error.code !== "EPERM") {
      throw error;
    }
    // WHY: on Linux the database files belong to the user of the container.
    spawnSync(
      "docker",
      [
        "run",
        "--rm",
        "-v",
        `${volumes}:/v`,
        "alpine",
        "rm",
        "-rf",
        "/v/postgres",
      ],
      { stdio: "inherit" },
    );
    rmSync(volumes, { recursive: true, force: true });
  }
}

async function reset(name) {
  await stop(name);
  deleteVolumes(name);
  rmSync(join(folderOf(name), ".env"), { force: true });
  const backend = backendOf(name);
  if (backend !== null) {
    rmSync(join(backend, ".env"), { force: true });
    rmSync(join(backend, "reports.db"), { force: true });
  }
  console.log(`The data and the .env file of ${name} are deleted.`);
  return 0;
}

async function chooseExample(examples) {
  if (!process.stdin.isTTY) {
    throw new ExampleError(
      `Name an example: ${examples.join(", ")}. For instance: npm start ${examples[0]}`,
    );
  }
  examples.forEach((name, index) => console.log(`${index + 1}. ${name}`));
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const answer = (await prompt.question("Which example? ")).trim();
  prompt.close();
  return examples[Number(answer) - 1] ?? answer;
}

const actions = { start, stop, reset };

async function main() {
  const [action, wanted] = process.argv.slice(2);
  const examples = listExamples();
  const name = wanted ?? (await chooseExample(examples));
  if (!examples.includes(name)) {
    throw new ExampleError(
      `There is no example "${name}". Examples: ${examples.join(", ")}`,
    );
  }
  return actions[action](name);
}

main().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error instanceof ExampleError ? error.message : error);
    process.exit(1);
  },
);
