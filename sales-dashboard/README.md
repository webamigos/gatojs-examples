# Sales Dashboard

A dashboard with one feature of its own: the sales of a company with five branches. You choose a period and a branch, and see three numbers with their trend and the change since the period before, a chart of revenue by branch, and two rankings. Owners and admins see every branch, a branch manager sees only their own. Module: `charts`.

## Screenshots

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/sales-dark.png">
  <img src="docs/screenshots/sales-light.png" alt="The Sales page of the owner: revenue, orders and average order value with their trends, and a chart of revenue by branch and week" width="720">
</picture>

_The Sales page of the owner: revenue, orders and average order value with their trends, and a chart of revenue by branch and week._

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/sales-lists-dark.png">
  <img src="docs/screenshots/sales-lists-light.png" alt="The lower part of the page: revenue by branch, where each name opens the page of this branch, and the five best products" width="720">
</picture>

_The lower part of the page: revenue by branch, where each name opens the page of this branch, and the five best products._

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/branch-manager-dark.png">
  <img src="docs/screenshots/branch-manager-light.png" alt="The same page for Pavel, who manages Station Road: only this branch, without a choice of the branch" width="720">
</picture>

_The same page for Pavel, who manages Station Road: only this branch, without a choice of the branch._

## Start this example

From the root of the repository:

```bash
npm start sales-dashboard
```

Or in this folder, without the script of the repository:

```bash
npm install
npm run dev:local
npm run seed:demo   # in a second terminal, when the app runs
```

The demo company is Orlefen Home, a shop with furniture and things for the home. It has 14 months of sales up to today. A later start adds the days since the last one. Accounts (local only, password `demo-password`):

| Account              | Person          | Role in Orlefen Home | What they see                                     |
| -------------------- | --------------- | -------------------- | ------------------------------------------------- |
| `admin@example.com`  | Marta Lindqvist | owner                | Every branch; manages users                       |
| `tomas@example.com`  | Tomas Berger    | admin                | Every branch                                      |
| `ingrid@example.com` | Ingrid Solberg  | member               | Only Harbour, their branch                        |
| `pavel@example.com`  | Pavel Novotny   | member               | Only Station Road, their branch, which is falling |

## What to look at

- **The period and the branch are in the address.** Sign in as `admin@example.com`, open **Sales** and change both. Copy the address: another person with the same rights sees the same page.
- **One branch is falling.** Choose "Last 90 days". Station Road is the last one in **Revenue by branch**. Choose it, then "Own range" from the first month: the columns get lower over the year.
- **Days, weeks and months.** The chart shows days for up to 31 days, weeks for up to 183 days, and months for a longer period.
- **Nothing to compare with.** Choose "This year". The demo has no full year before it, so the page says "Nothing to compare with" and does not show a growth that never happened.
- **A manager sees one branch.** Sign in as `pavel@example.com`. Put the id of another branch in the address (`?branch=…`): the page still shows only Station Road.
- **The empty state.** Choose an own range from before the demo data.
- The feature was started with `npx gato new feature sales`. Everything it owns is in `src/features/sales/`, one page and one Prisma file.
- The tiles, the chart, the lists and the choice of the period come from the module `charts` (`npx gato add charts`). How they work: [Charts](https://docs.gatojs.com/modules/charts).

| File                                                              | What it does                                                                                      |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `src/app/[locale]/(app)/sales/page.tsx`                           | The page: the filters, the tiles, the chart and the lists                                         |
| `src/features/sales/module.ts`                                    | The menu entry and the permission to see every branch                                             |
| `src/features/sales/services/branch-scope.ts`, `sale-scope.ts`    | Who sees which branches and sales, in one place (`defineDataScope`)                               |
| `src/features/sales/services/queries/get-sales-overview-query.ts` | All numbers of the page                                                                           |
| `src/features/sales/services/sales-sums.ts`                       | Sums and rankings with Prisma, through the scope                                                  |
| `src/features/sales/services/sales-by-step.ts`                    | Sums by day, week or month in SQL, only for the branches that the scope gave                      |
| `src/features/sales/contracts/sales-filters.ts`                   | Reads the period and the branch from the address; a wrong value is ignored                        |
| `src/features/sales/chart-step.ts`, `revenue-series.ts`           | Days, weeks or months; one series for each branch                                                 |
| `src/features/sales/__tests__/`                                   | Unit and integration tests, also for a manager with a foreign branch id and for two organizations |
| `scripts/lib/demo-sales-plan.ts`                                  | The demo sales: always the same for the same days                                                 |
| `prisma/schema/sales.prisma`                                      | The tables `Branch` and `Sale`                                                                    |
| `projectModules` in `.gato/state.json`                            | How GatoJS knows the feature                                                                      |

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
In a project without migrations it also creates the first one in `prisma/migrations`: commit this folder.
When the port of the app (3000) or of the jobs worker (3100) is busy, it takes the next free one for this run and sets `APP_URL` to match, without changing `.env`. A busy port that you chose with `PORT` in the shell, or that a tunnel or proxy in `APP_URL` points to, stops it with an error.
`npm run dev:local -- --down` stops its containers and keeps the data. `npm run dev:local -- --reset` also deletes the data after a question: it empties `postgres`, `redis`, `minio` and `uploads` in `volumes/`. Files in another `STORAGE_LOCAL_PATH` stay. It stops without deleting when `volumes` or one of these folders is a symbolic link, or when another running container uses them. `--reset --yes` skips the question.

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
3. `npx prisma migrate dev` — applies the migrations in `prisma/migrations` to the database. When the folder has none yet, add `--name init` to create the first one, and commit the folder,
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
| `MAIL_PROVIDER`                 | `smtp`, `console` or a mail module's id (`resend`, `ses`); empty: detected    |
| `RESEND_API_KEY`                | Resend key; needs the optional `mail-resend` module                           |
| `SMTP_URL`                      | SMTP (dev/e2e: mailpit); wins over Resend when `MAIL_PROVIDER` is empty       |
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
npx gato update latest  # move to the newest stable GatoJS version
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

`globalSetup` **wipes the database** named by `DATABASE_URL` (default `postgresql://postgres:postgres@localhost:${DB_PORT:-5432}/gatojs_example_sales_dashboard_e2e`),
runs `admin:create --yes` and clears the mailpit inbox (`MAILPIT_URL`, default `http://localhost:8025`).
The reset happens only when the database name ends with `_e2e`; otherwise `globalSetup` aborts the run.
`docker compose up -d` starts only the Postgres server (and mailpit); it does not create the `gatojs_example_sales_dashboard_e2e` database.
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
   (the public address), `EMAIL_FROM`, `AUTH_PUBLIC_SIGNUP`, `MULTI_ORG`, and a mail provider: `SMTP_HOST` with its
   settings, or `RESEND_API_KEY` after `npx gato add mail-resend`.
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
npx gato add <module>               # add a module from GatoJS; several at once: npx gato add uploads webhooks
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
