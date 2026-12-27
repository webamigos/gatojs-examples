import { defineModule } from "@/shared/lib/modules/define-module";
import {
  DOCUMENT_FILE_MAX_BYTES,
  DOCUMENT_FILE_TYPES,
  DOCUMENT_UPLOAD_PURPOSE,
} from "./contracts/document-file";

export default defineModule({
  key: "documents",
  requires: ["api-keys", "audit-logs", "uploads"],
  nav: [
    {
      id: "documents.home",
      href: "/documents",
      labelKey: "nav",
      icon: "file-text",
      order: 5,
    },
  ],
  routePrefixes: ["/documents"],
  roles: ["owner", "admin", "member"],
  permissions: {
    "documents.manage": {
      defaultRoles: ["owner", "admin"],
      labelKey: "permission-manage",
    },
  },
  commands: ["documents.add", "documents.send", "documents.delete"],
  auditActions: [
    { action: "document.added", labelKey: "action-document-added" },
    { action: "document.deleted", labelKey: "action-document-deleted" },
  ],
  apiScopes: [{ key: "documents:read", labelKey: "scope-read" }],
  uploadPurposes: [
    {
      key: DOCUMENT_UPLOAD_PURPOSE,
      mimeTypes: DOCUMENT_FILE_TYPES,
      maxBytes: DOCUMENT_FILE_MAX_BYTES,
      visibility: "organization",
    },
  ],
});
