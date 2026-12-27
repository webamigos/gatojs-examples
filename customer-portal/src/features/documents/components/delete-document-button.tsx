"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { BusyButton } from "@/shared/components/busy-button";
import { rowControlProps, useRowMayLeave } from "@/shared/hooks/use-row-focus";
import type { DocumentRow } from "../contracts/document.types";
import { deleteDocumentCommand } from "../services/commands/delete-document-command";
import { useDocumentAction } from "./use-document-action";

interface DeleteDocumentButtonProps {
  document: Pick<DocumentRow, "id" | "title">;
  customer: string;
}

export function DeleteDocumentButton({
  document: { id, title },
  customer,
}: DeleteDocumentButtonProps) {
  const t = useTranslations("documents");
  const tc = useTranslations("common");
  const rowMayLeave = useRowMayLeave();
  const { execute, busy, dialog } = useDocumentAction();
  const [open, setOpen] = useState(false);

  async function confirm() {
    rowMayLeave(id, "remove");
    if (await execute(deleteDocumentCommand, { id }, t("deleted-success"))) {
      setOpen(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={t("delete-label", { title })}
        onClick={() => setOpen(true)}
        {...rowControlProps("remove", id)}
      >
        <Trash2 aria-hidden="true" />
      </Button>
      <AlertDialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("delete-title")}</AlertDialogTitle>
            <AlertDialogDescription className="wrap-anywhere">
              {t("delete-question", { title, customer })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>
              {tc("cancel")}
            </AlertDialogCancel>
            <BusyButton variant="destructive" busy={busy} onClick={confirm}>
              {t("delete")}
            </BusyButton>
          </AlertDialogFooter>
          {dialog}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
