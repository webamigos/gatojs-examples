# Plan: customer documents

Task mode: light.

Brightline, a print and packaging firm, shares documents with its customers. A customer is an organization. Staff are members with the role `admin`, the people of the customer have the role `member`. Every customer sees only their own documents.

## Files and signatures

Contracts, `module.ts`, `events.ts`, the Prisma model and the texts exist before the tests.

| File                                                                  | Export                                                                                                          |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `src/features/documents/services/commands/add-document-command.ts`    | `addDocumentCommand(input: unknown, confirmation?: unknown): Promise<OperationResult<{ id: string }>>`          |
| `src/features/documents/services/commands/send-document-command.ts`   | `sendDocumentCommand(input: unknown, confirmation?: unknown): Promise<OperationResult<{ id: string }>>`         |
| `src/features/documents/services/commands/delete-document-command.ts` | `deleteDocumentCommand(input: unknown, confirmation?: unknown): Promise<OperationResult>`                       |
| `src/features/documents/services/queries/list-documents-query.ts`     | `listDocumentsQuery(input: unknown): Promise<PaginatedResult<DocumentRow>>`                                     |
| `src/features/documents/command-hooks.ts`                             | `commandHooks` for `uploads.delete`                                                                             |
| `src/app/api/v1/documents/route.ts`                                   | `GET`, an `apiKeyRoute`                                                                                         |
| `src/features/customers/auth.ts`                                      | `authPlugin`, a better-auth `before` hook on `/organization/create`                                             |
| `src/features/documents/components/document-form.tsx`                 | `DocumentForm({ mode, customer, today })`, `mode` is `"add"` or `"send"`, `today` is a day such as `2027-01-20` |
| `src/features/documents/components/documents-table.tsx`               | `DocumentsTable({ result, filters, customer, canManage })`                                                      |
| `src/app/[locale]/(app)/documents/page.tsx`                           | The page: the form of the person's role and the list                                                            |

The file is stored first by the module `uploads` (`POST /api/uploads/raw?purpose=customer-document`). The command then connects the stored file (`uploadId`) with a document.

## Behaviors

World: Anna is `admin` in Acme and in Globex. Carol is `member` of Acme, Dan is `member` of Globex. "A file of X" is a row in `uploads` with the purpose `customer-document`, stored by X in the active organization.

### Add a document (`documents.manage`)

1. Anna in Acme adds `{ title: " Offer 1 ", kind: "OFFER", date: "2027-01-20", uploadId }` with her own file `offer.pdf` → `success: true`. The row has the title `Offer 1`, the kind `OFFER`, the date 20 January 2027 (UTC midnight), the file name `offer.pdf`, `createdById` of Anna and the organization Acme.
2. After it the audit log of Acme has one `document.added` entry and the event `documents.added` was sent with `{ documentId, kind: "OFFER" }`.
3. Carol (`member`) calls it → `success: false`, the code `core.denied`, no row.
4. The kind `FROM_CUSTOMER`, an empty title, a title of 201 characters, the date `2027-02-30` or an `uploadId` that is not a uuid → the code `documents.invalid`, no row. A title of 200 characters is fine.
5. A file of another person, a file stored in Globex while Acme is active, a file with the purpose `editor-image` and an unknown id → the code `documents.file-missing`, no row.
6. A file that already belongs to a document → the code `documents.file-in-use`, still one row.
7. In service mode (a `superadmin` who is not a member) without a confirmation → no row; with `{ serviceModeConfirmed: true, organizationId }` of the active organization → `success: true`.
8. No session → no row.

### Send a file to the company (every customer)

1. Carol in Acme sends `{ title: "Logo", uploadId }` with her own file → a row with the kind `FROM_CUSTOMER` and today's date in the timezone of the organization. At 2027-01-20 23:30 UTC an organization in `Europe/Warsaw` gets 21 January 2027.
2. An extra `kind: "INVOICE"` in the input changes nothing: the kind is `FROM_CUSTOMER`.
3. Anna, who has `documents.manage`, calls it → the code `documents.only-customers-send`, no row.
4. A file that Dan stored in Globex → the code `documents.file-missing`, no row.
5. The audit log has `document.added`, the event is `documents.added` with `{ documentId, kind: "FROM_CUSTOMER" }`.

### Delete a document (`documents.manage`)

1. Anna in Acme deletes a document of Acme → `success: true`. The document, its row in `uploads` and the stored file are gone. The audit log has `document.deleted`, the event `documents.deleted` carries `{ documentId }`.
2. Carol (`member`) → the code `core.denied`; the document stays, also when she sent it herself.
3. Anna with Globex active and the id of a document of Acme → the code `documents.not-found`; the document stays.
4. An id that is not a uuid → the code `documents.invalid`.

### Delete only the file

1. Carol calls `deleteUploadCommand({ id: uploadId })` for a file that she stored and that belongs to a document → the code `documents.file-in-use`; the file stays.
2. A file of hers without a document → `success: true`.

### Read the list

1. Acme has "Offer 1" (2027-01-20) and "Invoice 7" (2027-01-25), Globex has "Offer 9". Carol gets `Invoice 7`, `Offer 1` and `totalItems` 2. Dan gets only `Offer 9`.
2. A row is `{ id, title, kind, date: "2027-01-25", addedBy: "anna", fileName: "file.pdf", fileUrl: "/api/uploads/<uploadId>" }`. `addedBy` is `null` after the account was removed.
3. `{ search: "offer" }` as Carol → only `Offer 1`. `{ kind: "INVOICE" }` → only `Invoice 7`. An unknown kind or an unknown `sortBy` is ignored.
4. `{ sortBy: "title", sortDir: "asc" }` → `Invoice 7`, `Offer 1`.
5. No session → a redirect to `/sign-in`.

### Download

1. `GET /api/uploads/[id]` for a file of Acme: Carol gets 200 and the bytes, Dan gets 404, a visitor without a session gets 404.

### API: `GET /api/v1/documents`

1. A key of Acme with `documents:read` → 200 and `{ items: [{ id, title, kind, date: "2027-01-25", fileName, createdAt }], hasMore: false }`, the newest date first, nothing of Globex and no name of a person.
2. A key without the scope → 403. No key → 401.
3. `?limit=1` with two documents → one item and `hasMore: true`; `?limit=1&offset=1` → the other one and `hasMore: false`.
4. `?limit=0`, `?limit=101`, `?limit=abc` and `?offset=-1` → 422 and `{ error: "invalid_input" }`.

### The dashboard

The first page after sign-in is the dashboard. `app.homePath` cannot name the page of a project module: the tests of GatoJS switch project modules off and then reject the path.

`LatestDocuments({ documents })` in `src/features/documents/components/latest-documents.tsx`, `documents` is `DocumentRow[]`, the newest first. `src/features/documents/slots.ts` adds it to `dashboard.sections` as `documents.latest`.

1. Seven documents → a heading `Latest documents` and the first five titles, in the given order. The sixth is not there.
2. A title is a link to the file of the document, its accessible name is the title. The kind and the date (`Jan 20, 2027`) are next to it, outside the link.
3. A link `All documents` leads to `/documents`, also when there are no documents.
4. No documents → the text `No documents yet`.

### Who creates an organization

1. `auth.api.createOrganization` or `POST /api/auth/organization/create` with the session of a user with the global role `user`, also an `admin` of a customer → 403 with the code `ORGANIZATION_ADMIN_REQUIRED`, no organization.
2. A global `admin` → the organization exists.
3. No session → refused.

### Screens

1. `DocumentsTable` with `canManage: false` has a download link to `fileUrl` in each row and no delete button. With `canManage: true` each row has the button "Delete <title>"; it asks first, and only the confirmation calls the command with `{ id }`.
2. `DocumentsTable` without rows, a search and a kind shows "No documents yet".
3. `DocumentForm` in the mode `send` has no fields for the kind and the date and calls `sendDocumentCommand({ title, uploadId })`. In the mode `add` it has both, the date starts with `today`, and it calls `addDocumentCommand({ title, kind, date, uploadId })`. The button is off until there are a title and an uploaded file.

## Out of scope

Folders, versions, e-mails about a new document, a download through the API, and a separate portal outside this app.
