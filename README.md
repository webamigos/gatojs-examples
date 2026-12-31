# GatoJS examples

Example apps built with [GatoJS](https://docs.gatojs.com), a starting point for business web apps in Next.js: sign-in, organizations, users and optional modules.

## Start one

You need:

- Node 22.12 or newer,
- Docker, running,
- macOS or Linux (on Windows: WSL2),
- about 2 GB of free disk space for each example.

```bash
git clone https://github.com/webamigos/gatojs-examples.git
cd gatojs-examples
npm start minimal
```

`npm start` without a name shows a list. The first start installs the packages and takes a minute or two. Later starts take about half a minute.

At the end the command prints the address of the app, the e-mails of the demo accounts and their password. `Ctrl+C` stops the app and its containers. The data stays for the next start.

| Command                      | What it does                                          |
| ---------------------------- | ----------------------------------------------------- |
| `npm start <name>`           | Installs, starts and fills the example with data      |
| `npm run stop <name>`        | Stops the example, for instance from another terminal |
| `npm run reset <name>`       | Stops it and deletes its database and its `.env` file |
| `npm run screenshots <name>` | Takes the screenshots of a running example again      |

The scripts look for free ports, so another database on your computer is not a problem. You can run two examples at once. They share the cookies of `localhost`, so open the second one in a private window.

The demo passwords are public. The demo data is only for your own computer: the script refuses any database that is not on `localhost`.

## Examples

| Example                              | What it shows                                                                                                                                      | Look at first                                     |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| [`minimal`](minimal)                 | GatoJS with no modules: one company, English                                                                                                       | `src/gato.config.ts`, `.gato/state.json`          |
| [`customer-portal`](customer-portal) | A company shares documents with its customers, and each customer sees only their own. Invitations, three languages, an API and webhooks for an ERP | `src/features/documents/`, `scripts/seed-demo.ts` |
| [`requests`](requests)               | An internal tool with its own feature: purchase requests with numbers, approvals by one or two people, a "Waiting for me" list and the history     | `src/features/requests/request-workflow.ts`       |
| [`sales-dashboard`](sales-dashboard) | Sales of a company with several branches: numbers with a trend, a chart and rankings of a chosen period. Branch managers see only their branch     | `src/app/[locale]/(app)/sales/page.tsx`           |
| [`ai-assistant`](ai-assistant)       | Internal articles that an AI app such as Claude Code can search through MCP                                                                        | `src/features/articles/mcp-tools.ts`              |
| [`python-backend`](python-backend)   | A feature whose data lives in a separate Python service (FastAPI). Also needs [uv](https://docs.astral.sh/uv/getting-started/installation/)        | `frontend/src/features/reports/`, `backend/`      |

<table>
<tr>
<td><a href="minimal"><code>minimal</code></a><br>
<a href="minimal"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="minimal/docs/screenshots/users-dark.png">
  <img src="minimal/docs/screenshots/users-light.png" alt="The Users page of the admin: the global role, the status and the role in the organization of each person" width="400">
</picture></a>
</td>
<td><a href="customer-portal"><code>customer-portal</code></a><br>
<a href="customer-portal"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="customer-portal/docs/screenshots/customer-documents-dark.png">
  <img src="customer-portal/docs/screenshots/customer-documents-light.png" alt="Carol of the customer Acme sees only the documents of Acme and sends a file to Brightline" width="400">
</picture></a>
</td>
</tr>
<tr>
<td><a href="requests"><code>requests</code></a><br>
<a href="requests"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="requests/docs/screenshots/request-history-dark.png">
  <img src="requests/docs/screenshots/request-history-light.png" alt="A purchase request with its history: an approval, a rejection by finance with its reason, a reopen and a new approval" width="400">
</picture></a>
</td>
<td><a href="sales-dashboard"><code>sales-dashboard</code></a><br>
<a href="sales-dashboard"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="sales-dashboard/docs/screenshots/sales-dark.png">
  <img src="sales-dashboard/docs/screenshots/sales-light.png" alt="The Sales page: revenue, orders and average order value with their trends, and a chart of revenue by branch and week" width="400">
</picture></a>
</td>
</tr>
<tr>
<td><a href="ai-assistant"><code>ai-assistant</code></a><br>
<a href="ai-assistant"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="ai-assistant/docs/screenshots/connect-ai-app-dark.png">
  <img src="ai-assistant/docs/screenshots/connect-ai-app-light.png" alt="Anna allows Claude Code to read the data of Acme" width="400">
</picture></a>
</td>
<td><a href="python-backend"><code>python-backend</code></a><br>
<a href="python-backend"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="python-backend/frontend/docs/screenshots/reports-dark.png">
  <img src="python-backend/frontend/docs/screenshots/reports-light.png" alt="The Reports page: the list comes from the Python service" width="400">
</picture></a>
</td>
</tr>
</table>

Each folder is a complete project with its own README. It also starts without the scripts of this repository: `npm install`, `npm run dev:local`, and `npm run seed:demo` in a second terminal. In `python-backend` run them in `frontend/`, after the step in its README. That way the app uses port 3000.

## Start your own project

Do not copy an example. Create a new project, so that you get the newest GatoJS and your own name and secrets:

```bash
npm create gato-app
```

The command asks which modules you want. Then copy the parts you need from an example, for instance a folder from `src/features/`.

## Update an example

```bash
cd minimal
npm install
npx gato update <version>
```

Read what the command prints: it tells you when a migration is needed. The version of an example is in its `.gato/state.json`.

## Refresh the screenshots

The images in `<example>/docs/screenshots/` come from a script. Take them again after an update of GatoJS: start the example with new demo data and without the dev console, then run the script in a second terminal.

```bash
npm run reset requests
GATO_DEVTOOLS=false npm start requests
npm run screenshots requests   # in a second terminal
```

The script signs in as the demo accounts and takes each page at 1440×900, in light and in dark. The pages of each example are in `scripts/screenshots/shots.mjs`. After `--`, `--only <page>` takes one page and `--url <address>` uses an app that `npm start` did not start, for instance `npm run screenshots requests -- --only approve-dialog`. Look at every image before you commit it.

## License

[Apache-2.0](LICENSE)
