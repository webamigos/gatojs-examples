"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/routing";
import { useServiceModeAction } from "@/shared/components/service-mode/use-service-mode-action";
import type { OperationResult } from "@/shared/types/common";

type DocumentCommand<TInput> = (
  input: TInput,
  confirmation?: unknown,
) => Promise<OperationResult<unknown>>;

export function useDocumentAction() {
  const te = useTranslations("errors");
  const router = useRouter();
  const { run, dialog } = useServiceModeAction();
  const [busy, setBusy] = useState(false);

  async function execute<TInput>(
    command: DocumentCommand<TInput>,
    input: TInput,
    successMessage: string,
  ): Promise<boolean> {
    setBusy(true);
    try {
      const result = await run(command, input);
      if (result === null) {
        return false;
      }
      if (!result.success) {
        toast.error(result.error ?? te("generic"));
        return false;
      }
      toast.success(successMessage);
      router.refresh();
      return true;
    } catch {
      toast.error(te("connection"));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { execute, busy, dialog };
}
