"use client";

import { useId, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileUpload } from "@/features/uploads/components/file-upload";
import { BusyButton } from "@/shared/components/busy-button";
import {
  DOCUMENT_FILE_TYPES,
  DOCUMENT_UPLOAD_PURPOSE,
} from "../contracts/document-file";
import type { StaffDocumentKind } from "../contracts/document-kinds";
import { TITLE_MAX_LENGTH } from "../contracts/document.schemas";
import { addDocumentCommand } from "../services/commands/add-document-command";
import { sendDocumentCommand } from "../services/commands/send-document-command";
import { KindSelect } from "./kind-select";
import { useDocumentAction } from "./use-document-action";

interface DocumentFormProps {
  mode: "add" | "send";
  customer: string;
  today: string;
}

export function DocumentForm({ mode, customer, today }: DocumentFormProps) {
  const t = useTranslations("documents");
  const { execute, busy, dialog } = useDocumentAction();
  const id = useId();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<StaffDocumentKind>("OFFER");
  const [date, setDate] = useState(today);
  const [uploadId, setUploadId] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState(0);

  function save(file: string): Promise<boolean> {
    return mode === "add"
      ? execute(
          addDocumentCommand,
          { title, kind, date, uploadId: file },
          t("added-success"),
        )
      : execute(
          sendDocumentCommand,
          { title, uploadId: file },
          t("sent-success"),
        );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (uploadId === null || !(await save(uploadId))) {
      return;
    }
    setTitle("");
    setUploadId(null);
    setSavedCount((count) => count + 1);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t(`${mode}-title`)}</CardTitle>
        <CardDescription>
          {t(`${mode}-description`, { customer })}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor={`${id}-title`}>{t("field-title")}</Label>
              <Input
                id={`${id}-title`}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={TITLE_MAX_LENGTH}
                required
              />
            </div>
            {mode === "add" && (
              <>
                <div className="space-y-2">
                  <Label id={`${id}-kind`}>{t("field-kind")}</Label>
                  <KindSelect
                    labelId={`${id}-kind`}
                    value={kind}
                    onChange={setKind}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${id}-date`}>{t("field-date")}</Label>
                  <Input
                    id={`${id}-date`}
                    type="date"
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    required
                  />
                </div>
              </>
            )}
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">{t("field-file")}</p>
            <div onChangeCapture={() => setUploadId(null)}>
              <FileUpload
                key={savedCount}
                purpose={DOCUMENT_UPLOAD_PURPOSE}
                accept={DOCUMENT_FILE_TYPES.join(",")}
                onUploaded={(upload) => setUploadId(upload.id)}
              />
            </div>
          </div>
          <BusyButton
            type="submit"
            busy={busy}
            disabled={!title.trim() || uploadId === null}
          >
            {t(mode)}
          </BusyButton>
        </form>
        {dialog}
      </CardContent>
    </Card>
  );
}
