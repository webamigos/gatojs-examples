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

`npm start` without a name shows a list. The first start installs the packages and takes a minute or two. Later starts take less than half a minute.

At the end the command prints the address of the app, the e-mails of the demo accounts and their password. `Ctrl+C` stops the app and its containers. The data stays for the next start.

| Command                | What it does                                          |
| ---------------------- | ----------------------------------------------------- |
| `npm start <name>`     | Installs, starts and fills the example with data      |
| `npm run stop <name>`  | Stops the example, for instance from another terminal |
| `npm run reset <name>` | Stops it and deletes its database and its `.env` file |

The scripts look for free ports, so another database on your computer is not a problem. You can run two examples at once. They share the cookies of `localhost`, so open the second one in a private window.

The demo passwords are public. The demo data is only for your own computer: the script refuses any database that is not on `localhost`.

## Examples

| Example                            | What it shows                                                                                                                                    | Look at first                                                 |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| [`minimal`](minimal)               | GatoJS with no modules: one company, English                                                                                                     | `src/gato.config.ts`, `.gato/state.json`                      |
| [`saas`](saas)                     | Many organizations, public sign-up, three languages, and the modules for audit log, API keys, webhooks, uploads, legal pages and background jobs | `.env.example`, `src/features/legal/`, `scripts/seed-demo.ts` |
| [`requests`](requests)             | An internal tool with its own feature: purchase requests with numbers and approval                                                               | `src/features/requests/`, `prisma/schema/requests.prisma`     |
| [`ai-assistant`](ai-assistant)     | Internal articles that an AI app such as Claude Code can search through MCP                                                                      | `src/features/articles/mcp-tools.ts`                          |
| [`python-backend`](python-backend) | A feature whose data lives in a separate Python service (FastAPI). Also needs [uv](https://docs.astral.sh/uv/getting-started/installation/)      | `src/features/reports/`, `service/`, `src/gato.config.ts`     |

Each folder is a complete project with its own README. It also starts without the scripts of this repository: `npm install`, `npm run dev:local`, and `npm run seed:demo` in a second terminal. That way the app uses port 3000.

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

## License

[Apache-2.0](LICENSE)
