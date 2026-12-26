"use client";

import { useId, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "@/i18n/routing";
import { BusyButton } from "@/shared/components/busy-button";
import { useServiceModeAction } from "@/shared/components/service-mode/use-service-mode-action";
import { TITLE_MAX_LENGTH } from "../contracts/request.schemas";
import { createRequestCommand } from "../services/commands/create-request-command";

export function CreateRequestForm() {
  const t = useTranslations("requests");
  const te = useTranslations("errors");
  const router = useRouter();
  const { run, dialog } = useServiceModeAction();
  const id = useId();
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    const result = await run(createRequestCommand, { title, amount });
    if (result === null) {
      return;
    }
    if (!result.success) {
      toast.error(result.error ?? te("generic"));
      return;
    }
    toast.success(t("created-success", { number: result.data?.number ?? "" }));
    setTitle("");
    setAmount("");
    router.refresh();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await save();
    } catch {
      toast.error(te("connection"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-4">
        <div className="min-w-64 flex-1 space-y-2">
          <Label htmlFor={`${id}-title`}>{t("field-title")}</Label>
          <Input
            id={`${id}-title`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={TITLE_MAX_LENGTH}
            required
          />
        </div>
        <div className="w-40 space-y-2">
          <Label htmlFor={`${id}-amount`}>{t("field-amount")}</Label>
          <Input
            id={`${id}-amount`}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            inputMode="decimal"
            autoComplete="off"
            required
          />
        </div>
        <BusyButton
          type="submit"
          busy={busy}
          disabled={!title.trim() || !amount.trim()}
        >
          {t("create")}
        </BusyButton>
      </form>
      {dialog}
    </>
  );
}
