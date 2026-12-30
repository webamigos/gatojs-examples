# Python Backend

The app keeps its reports in a separate Python service, written with FastAPI. The browser talks only to the app. The app signs each request to the service and says for which organization it is.

```text
python-backend/
├── frontend/   the GatoJS project
└── backend/    the Python service
```

Each side has its own dependencies and its own `.env`. The guide [Frontend and backend in one repository](https://docs.gatojs.com/guides/frontend-and-backend-in-one-repository) explains this layout, with CI, git hooks and deploys.

## Screenshots

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="frontend/docs/screenshots/reports-dark.png">
  <img src="frontend/docs/screenshots/reports-light.png" alt="The Reports page: the list comes from the Python service" width="720">
</picture>

_The Reports page: the list comes from the Python service._

## Start this example

You also need [uv](https://docs.astral.sh/uv/getting-started/installation/), which runs the Python service. It downloads Python packages at the first start.

From the root of the repository:

```bash
npm start python-backend
```

Or in this folder, without the script of the repository:

```bash
cp backend/.env.example backend/.env
cd frontend
npm install
npm run dev:local
npm run seed:demo   # in a second terminal, when the app runs
```

`npm run dev:local` starts the database, the app and the service, and stops them together.

Accounts (local only, password `demo-password`): `admin@example.com`, `anna@example.com` (admin of Acme), `basia@example.com` (member of Acme).

## What to look at

- Sign in, open **Reports** and add one. The service stores it in its own SQLite database, `backend/reports.db`.
- Read the log of the start: the lines with `[backend]` come from the service.
- Open the address of the service in the browser. It answers `unauthorized`, because the request has no signature.
- Run the tests of the service: `cd backend && uv run --no-project --with-requirements requirements-dev.txt pytest`.

Both `.env` files hold the same secret, `REPORTS_SERVICE_SECRET`. The one in the example is public, so make your own in a real project.

| File                                                        | What it does                                                |
| ----------------------------------------------------------- | ----------------------------------------------------------- |
| `frontend/src/gato.config.ts`                               | `dev.processes`: `npm run dev:local` starts the service too |
| `frontend/src/features/reports/services/reports-service.ts` | The client of the service                                   |
| `frontend/src/features/reports/services/`                   | A query and a command that call it                          |
| `frontend/src/features/reports/__tests__/`                  | Tests with a fake service                                   |
| `backend/gato_auth.py`                                      | Checks the signature of a request                           |
| `backend/main.py`, `backend/reports.py`                     | The service                                                 |
| `backend/test_service.py`                                   | Its tests                                                   |

In your own repository `frontend/` and `backend/` are at the top. Run `npx gato subfolder` in `frontend/`, and GitHub runs the workflows of the app. This example does not do it, because the repository holds several apps.
