# Customer Portal

A company shares offers, orders, delivery notes and invoices with its customers in one place. Each customer signs in and sees only their own documents, and can send files back.

The company here is Brightline, a print and packaging firm. It does not exist. Acme and Globex are its customers. Modules: `audit-logs`, `api-keys`, `webhooks`, `uploads`, `legal` and `jobs` (with the modules they need: `storage` and `encryption`). Languages: English, Polish and German.

## Screenshots

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/customer-documents-dark.png">
  <img src="docs/screenshots/customer-documents-light.png" alt="Carol of the customer Acme sees only the documents of Acme and sends a file to Brightline" width="720">
</picture>

_Carol of the customer Acme sees only the documents of Acme and sends a file to Brightline._

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/staff-documents-dark.png">
  <img src="docs/screenshots/staff-documents-light.png" alt="Anna of Brightline adds and deletes the documents of Acme" width="720">
</picture>

_Anna of Brightline adds and deletes the documents of Acme._

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/customer-switcher-dark.png">
  <img src="docs/screenshots/customer-switcher-light.png" alt="Anna changes the customer at the top of the sidebar" width="720">
</picture>

_Anna changes the customer at the top of the sidebar._

## Start this example

From the root of the repository:

```bash
npm start customer-portal
```

Or in this folder, without the script of the repository:

```bash
npm install
npm run dev:local
npm run seed:demo   # in a second terminal, when the app runs
```

Accounts (local only, password `demo-password`):

| Account             | Who it is                                   | What this person sees                         |
| ------------------- | ------------------------------------------- | --------------------------------------------- |
| `anna@example.com`  | Works at Brightline, serves Acme and Globex | The documents of both, one customer at a time |
| `basia@example.com` | Works at Brightline, serves only Globex     | The documents of Globex                       |
| `carol@example.com` | Works at the customer Acme                  | The documents of Acme                         |
| `dan@example.com`   | Works at the customer Globex                | The documents of Globex                       |
| `admin@example.com` | Manages the app at Brightline               | Every customer and every account              |

## What to look at

- **A customer sees only their own documents.** Sign in as `carol@example.com`, then in a private window as `dan@example.com`. The lists have nothing in common.
- **A link does not help either.** As Carol, copy the address of a **Download** button and open it as Dan. The answer is 404, the same as for a file that does not exist.
- **The company works with many customers.** Sign in as `anna@example.com` and change the customer at the top of the sidebar. Add a document and look at the list as the customer.
- **A customer only reads and sends.** Carol has no button to delete or to add an invoice. She can send a file to Brightline, and it appears as “From customer”.
- **Every change has an author.** As Anna, open **Audit log**.
- **People come by invitation.** As Anna, open **Members** and invite somebody. The mail is in the local mailbox: the first start printed its address. Choose the role **Member** for people of the customer. **Admin** is for your own staff, because it may add and delete documents.
- **Only the company adds a customer.** As `admin@example.com`, choose **Create organization** in the list at the top of the sidebar. Everybody else sees this entry too, but the server refuses.
- **Three languages.** Open `/de/documents` or `/pl/documents`. The terms at `/de/terms` are sample texts.

## The link to your ERP

Most companies already have their documents in an ERP or an accounting program. Two modules connect it, for one customer at a time:

- **API key**: the ERP reads the list with the key that the first start printed: `GET /api/v1/documents?limit=50&offset=0`. The key belongs to Acme, so it never sees Globex. The calls are under **API keys**. The files themselves are not in the API of this example.
- **Webhook**: the app tells the ERP about `documents.added` and `documents.deleted`, for instance when a customer sends a file. The example endpoint is off: enter your own address before you turn it on.

## What a customer is here

A customer is an organization of GatoJS. The staff of the company are members of the organizations they serve, with the role **Admin**. The people of the customer have the role **Member**. The same set-up fits the branches of a company or the companies of a group.

This means that customers and staff use the same app. It is not a separate portal with its own address and look. Such a portal is only an idea, and [we collect opinions about it](https://github.com/webamigos/gatojs/discussions/641).

| File                                        | What it does                                                                                                                                                                                                    |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/features/documents/module.ts`          | Menu entry, the permission `documents.manage`, the allowed files, audit actions and the scope for an API key                                                                                                    |
| `src/features/documents/services/commands/` | Add, send and delete a document                                                                                                                                                                                 |
| `src/features/documents/services/queries/`  | The list with search, a filter, sorting and pages                                                                                                                                                               |
| `src/features/documents/command-hooks.ts`   | Nobody deletes a file while a document needs it                                                                                                                                                                 |
| `src/app/api/v1/documents/route.ts`         | The list for an API key                                                                                                                                                                                         |
| `src/features/documents/__tests__/`         | Tests, also for the border between two customers                                                                                                                                                                |
| `src/features/customers/auth.ts`            | Only a global admin creates an organization                                                                                                                                                                     |
| `src/features/documents/slots.ts`           | The newest documents on the dashboard, the first page after sign-in                                                                                                                                             |
| `src/features/legal/`                       | Cookie banner and sample terms in three languages                                                                                                                                                               |
| `src/features/*/i18n/de.json`               | German texts for documents, files, sign-in, account and legal pages. Most pages for staff (members, audit log, API keys, webhooks, jobs) are still English, as `npx gato locales` leaves them in a new language |
| `.env.example`                              | `MULTI_ORG=true` and `AUTH_PUBLIC_SIGNUP=false`: many customers, by invitation only                                                                                                                             |
| `scripts/seed-demo.ts`                      | The accounts and documents of this example                                                                                                                                                                      |
| `docs/plans/`                               | The plan of the feature, written before the code                                                                                                                                                                |
| `projectModules` in `.gato/state.json`      | How GatoJS knows the two features of this project                                                                                                                                                               |

The rest of this file is the README of every GatoJS project.

## Getting started

Created with `npm create gato-app`? Follow the “Next steps” the wizard printed: they finish any remaining setup and start the app. Your ports are in `.env`.

### Manual setup (cloned without the wizard)

Requirements: Node `^22.12 || ^24 || ^26` (`engines` in `package.json`), npm, Docker.
On macOS or Linux; on Windows, work inside WSL2.

```bash
npm install
cp .env.example .env
docker compose up -d
npx prisma migrate dev --name init
npm run admin:create -- --email <email>
npm run dev
```

A new project's languages: `npm create gato-app` takes `--locales <codes>` and `--default-locale <code>` (only `en` by default); later `npx gato locales <codes>`.
Working in the GatoJS repository itself? Run `npm ci` first; `npx gato <command>` then works there too.

One command instead of the steps above: `npm run dev:local` (its own Compose project, free ports, database schema and the app). It can also start your own service, see [Start another service with `dev:local`](#start-another-service-with-devlocal).

1. `cp .env.example .env` — set `BETTER_AUTH_SECRET` (at least 32 characters, e.g. `openssl rand -base64 32`).
   Do this before `docker compose up -d`, because Compose reads the ports from `.env` (`DB_PORT`, `MAILPIT_UI_PORT`, `MAILPIT_SMTP_PORT`).
2. `docker compose up -d` — PostgreSQL 16 (`localhost:5432`) and mailpit (UI `http://localhost:8025`, SMTP `localhost:1025`).
   Change a busy port with `DB_PORT`, `MAILPIT_UI_PORT`, `MAILPIT_SMTP_PORT` (then fix `DATABASE_URL` / `SMTP_URL` in `.env` too).
   On macOS the container also starts next to a local Postgres on `127.0.0.1:5432`, and `localhost:5432` then reaches the local server;
   `npm create gato-app` moves busy ports on its own and writes them to `.env`.
   `npm run test:integration` and `npm run test:e2e` read the moved ports from `.env`.
   Integration tests that need Redis run only with `INTEGRATION_REDIS_URL` set; without it they are skipped.
   The variable is read from the shell, not from `.env`: `INTEGRATION_REDIS_URL=redis://localhost:6379/15 npm run test:integration`.
   They run in 4 processes, each with its own copy of the test database (`<name>_test` gives `<name>_1_test`, `<name>_2_test`, …) and its own Redis database.
   The copies are dropped and created again at the start of every run. `INTEGRATION_WORKERS` (1 to 16, also from the shell) changes the number of processes;
   the run falls back to one, and prints why, when PostgreSQL has too few free connections (20 for each process) or Redis too few databases.
3. `npx prisma migrate dev --name init` — creates the first migration and the database schema. The project ships without migrations: commit the `prisma/migrations` directory,
   because `npx prisma migrate deploy` (Railway, the `migrate` service in self-hosting) only applies existing migrations and reports "No pending migrations" without them.
4. `npm run admin:create -- --email <email>` — creates the administrator and the first organization.
   Without `--password` the password is generated and printed once. Options: `--password`, `--name`, `--org-name`, `--yes`,
   `--role admin|superadmin` (default `admin`; `superadmin` is the service account of the team that builds and supports the app). The script never lowers a role.
5. `npm run dev` — the app on `http://localhost:3000`. Open it at the address from `APP_URL`: `127.0.0.1` is a different origin and sign-in
   then fails with `403 INVALID_ORIGIN`. Emails (invitations, password reset) show up in mailpit.
   The dev console (`Alt+Shift+G`) shows commands, events, permissions, SQL and requests; it runs only in `npm run dev`: on by default with `TARGET_ENV=local`, and `GATO_DEVTOOLS=true` turns it on for any other target except `production`.

### Start another service with `dev:local`

A service in any language starts and stops together with the app when `src/gato.config.ts` names it. A Python example:

```ts
export default defineGatoConfig({
  dev: {
    processes: [
      {
        name: "reports",
        command: "uv",
        args: ["run", "--env-file", ".env", "uvicorn", "main:app", "--reload"],
        cwd: "services/reports",
        portEnv: "UVICORN_PORT",
        urlEnv: "REPORTS_SERVICE_URL",
      },
    ],
  },
});
```

- Add `dev` next to the settings that are already in the file. `cwd` is relative to the project root; a sibling folder such as `../reports` works too.
- `dev:local` picks a free port from 4100 and gives it to the service in `portEnv`. The app and the worker get `http://localhost:<port>` in `urlEnv`.
- The service gets the environment of your shell, without `PORT`, and nothing from the app's `.env`. Its secrets come from its own env file (here `services/reports/.env`, read by `uv`) or from the shell.
- `command` and `args` run without a shell: no `&&`, `$VARIABLE` or `*`.
- When one process ends, or on Ctrl+C, all of them stop. A second Ctrl+C stops them at once.
- Only `dev:local` reads `dev`; `npm run dev`, the build and production ignore it.
- It does not work on native Windows (use WSL2), or for a program that moves itself to the background.

### Without Docker

Docker is optional: the app needs only a PostgreSQL it can reach (`npm create gato-app` asks, or `--database own --database-url <url>`).
In `.env`:

- `DATABASE_URL` — your PostgreSQL, e.g. `postgresql://postgres:postgres@localhost:5432/my_app`;
- `MAIL_PROVIDER=console` (emails are logged, not sent) or a real SMTP relay (`MAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`,
  `SMTP_USER`, `SMTP_PASS`, with `SMTP_URL` empty): the default `SMTP_URL` points to the mailpit from `docker compose`, and without it
  invitations and password resets are not delivered;
- `REDIS_URL` — only with the `jobs` module: its worker needs Redis.

Then:

```bash
npx prisma migrate dev --name init
npm run admin:create -- --email <email>
npm run dev
```

## Environment variables

| Variable                        | Description                                                                   |
| ------------------------------- | ----------------------------------------------------------------------------- |
| `DATABASE_URL`                  | PostgreSQL connection                                                         |
| `BETTER_AUTH_SECRET`            | better-auth secret, at least 32 characters                                    |
| `APP_URL`                       | Public app URL (better-auth, links in emails)                                 |
| `MAIL_PROVIDER`                 | `smtp`, `resend` or `console`; empty: detected from the settings below        |
| `RESEND_API_KEY`                | Resend key                                                                    |
| `SMTP_URL`                      | SMTP (dev/e2e: mailpit); takes precedence over Resend                         |
| `SMTP_HOST`, `SMTP_PORT`, …     | Your own SMTP server (instead of `SMTP_URL`); production needs a provider     |
| `EMAIL_FROM`                    | Email sender                                                                  |
| `AUTH_PUBLIC_SIGNUP`            | `true`: public sign-up; default `false` (invitation only)                     |
| `MULTI_ORG`                     | `true`: many organizations and `OrgSwitcher`; default `false`                 |
| `ADMIN_IMPERSONATION`           | `true`: a client admin can impersonate a regular user                         |
| `IMPERSONATION_SESSION_SECONDS` | Impersonation session length in seconds (60 to 28800, default 1800)           |
| `IMPERSONATION_NOTIFY`          | `true`: email the user about impersonation; default `false`                   |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Default values for `admin:create` (optional)                                  |
| `LOG_LEVEL`                     | Log level: `debug`, `info` (default), `warn`, `error`, `silent`               |
| `LOG_FORMAT`                    | `pretty`, `json`, `none`; the default depends on `TARGET_ENV` and OTLP        |
| `OTEL_EXPORTER_OTLP_ENDPOINT`   | OpenTelemetry log export (optional)                                           |
| `TARGET_ENV`                    | Where the app runs (`local`, `production`, …); empty: derived from `NODE_ENV` |
| `GATO_DEVTOOLS`                 | Dev console; empty: on with `TARGET_ENV=local` in dev                         |
| `REDIS_URL`                     | Redis for the sign-in and API limits, shared across replicas (optional)       |
| `CALL_LOG_RETENTION_DAYS`       | Days the log of API calls is kept (1 to 365, default 30)                      |

Module variables are appended by `gato generate` in the `# gato:modules:start/end` region of `.env.example`.

## Commands

```bash
npm run verify        # lint, typecheck, tests, build, turbo (the `test`, `typecheck` and `lint` tasks in workspaces; does nothing without packages), hook tests and `gato doctor --files`
npm test              # Vitest: your tests, the GatoJS checks of your code, and the tests next to changed GatoJS files
npm run test:all      # Vitest: every test, also those of GatoJS
npm run test:integration      # the same choice as npm test, on a real PostgreSQL
npm run test:integration:all  # every integration test
npm run test:e2e      # build + Playwright (needs docker compose up -d)
npx gato generate     # refresh the files generated by gato
```

### Which tests run

GatoJS runs its own tests before a release, so `npm test`, `npm run verify` and `npm run test:integration` leave out the tests of GatoJS code that you did not change.
The GatoJS tests that check your code always run: `src/__tests__` and every `*.project.test.ts`.
When you change or eject a GatoJS file, the tests of its feature run again. The last line of a run says how many test files were left out.

- A changed GatoJS file outside `src/`, `scripts/`, `packages/` and `e2e/`, for example a Prisma schema, brings no tests back: run `npm run test:all` after such a change.
- Run `npm run test:all` after `npx gato update` and after a dependency upgrade. `ci.yml` does it on its own when the GatoJS version or `package-lock.json` changes.
- A path always works: `npm test -- src/features/users` or `npx vitest run src/features/users`.
- `GATO_ALL_TESTS=true` makes `npm test`, `npm run verify` and `npm run test:integration` run every test.

### E2E

`npm run test:e2e` builds the app and starts two standalone servers (`node .next/standalone/server.js`) with different env:

- project `core-auth`: port `E2E_CORE_PORT` (3000), `MULTI_ORG=false`, `AUTH_PUBLIC_SIGNUP=false`;
- project `multi-org`: port `E2E_MULTI_ORG_PORT` (3001), `MULTI_ORG=true`, `AUTH_PUBLIC_SIGNUP=true`.

`globalSetup` **wipes the database** named by `DATABASE_URL` (default `postgresql://postgres:postgres@localhost:${DB_PORT:-5432}/gatojs_example_customer_portal_e2e`),
runs `admin:create --yes` and clears the mailpit inbox (`MAILPIT_URL`, default `http://localhost:8025`).
The reset happens only when the database name ends with `_e2e`; otherwise `globalSetup` aborts the run.
`docker compose up -d` starts only the Postgres server (and mailpit); it does not create the `gatojs_example_customer_portal_e2e` database.
Prisma creates it (`prisma db push` / `prisma migrate reset`) on the first `globalSetup` run:

```bash
docker compose up -d
npm run test:e2e
```

## Railway

GatoJS ships no Railway config file: Railway deprecated `railway.toml`/`railway.json` in favour of
[Infrastructure as Code](https://docs.railway.com/infrastructure-as-code) (files stop being read on 2027-01-01,
[config as code](https://docs.railway.com/config-as-code)). Set these in the Railway dashboard or in your own IaC file:
builder `Dockerfile`, pre-deploy command `node_modules/.bin/prisma migrate deploy`, start command `node server.js`,
healthcheck path `/api/healthcheck`, restart policy on failure (at most 3 retries).
More in the [Railway guide](https://docs.gatojs.com/deployment/railway).

1. Create a project with a PostgreSQL service and an app service from this repository, with the settings above.
2. Set the variables: `DATABASE_URL` (a reference to Postgres), `BETTER_AUTH_SECRET`, `APP_URL`
   (the public address), `RESEND_API_KEY`, `EMAIL_FROM`, `AUTH_PUBLIC_SIGNUP`, `MULTI_ORG`.
3. Commit the `prisma/migrations` directory: before every deployment Railway runs `node_modules/.bin/prisma migrate deploy`.
   Healthcheck: `/api/healthcheck`.
4. After the first deployment create the administrator:

   ```bash
   railway run npm run admin:create -- --email <email>
   ```

   `railway run` runs the script **on your computer** with the variables from Railway, so `DATABASE_URL` must be
   reachable from outside (the public Postgres URL, e.g. `DATABASE_PUBLIC_URL`), not the internal `*.railway.internal` address:

   ```bash
   railway run sh -c 'DATABASE_URL="$DATABASE_PUBLIC_URL" npm run admin:create -- --email <email>'
   ```

5. Accounts at handover: the team that built the app gets `--role superadmin`, the client gets the default `admin`.
   Only a superadmin can change or remove a superadmin account, so we remove ours ourselves after the support period.

## GatoJS modules

`npx gato <command>` runs the project's gato-cli; `npm run gato -- <command>` does the same without `node_modules`.

```bash
npx gato list                       # installed modules and those available in GatoJS
npx gato add <module>               # add a module from GatoJS
npx gato remove <module> [--force]  # remove a module (--force: also locally changed files)
```

- `add` and `list` fetch GatoJS from the `webamigos/gatojs` repository, so they need access to it (a signed-in `git`). Change the source with `--source <url|path>` or the `GATO_SOURCE` variable: `https://`, `ssh://`, `file://`, `git@` and a local path are allowed.
- `add` and `remove` run `npm install` by default; `--no-install` skips it.
- `add` and `remove` change the database schema: create and commit a migration (`npx prisma migrate dev --name <name>`).
- Modules with services need a separate profile or an extra process:
  - if you have the `storage` module with S3 storage, run `docker compose --profile s3 up -d`;
  - if you have the `jobs` module, the worker runs as a separate process: build it with the `worker:build` script and start it with the `worker:start` script in a second terminal (both scripts are in the module's `package.json`); the admin page is `/admin/jobs` (global admin), and `npx gato doctor --jobs` checks Redis and the worker. Details: https://docs.gatojs.com/modules/jobs
- Project modules (features written in the project) are in `projectModules` in `.gato/state.json`; `remove` does not delete them.

## GatoJS

Core and module code comes from GatoJS (`.gato/state.json`); send general fixes to the `webamigos/gatojs` repo.
