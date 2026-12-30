"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "@/i18n/routing";
import { useServiceModeAction } from "@/shared/components/service-mode/use-service-mode-action";
import { createReportCommand } from "../services/commands/create-report-command";

export function NewReportForm() {
  const t = useTranslations("reports");
  const router = useRouter();
  const { run, dialog } = useServiceModeAction();
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [title, setTitle] = useState("");

  function changeTitle(value: string) {
    setTitle(value);
    setRequestId(crypto.randomUUID());
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const result = await run(createReportCommand, { requestId, title });
    if (result === null) {
      return;
    }
    if (result.success) {
      changeTitle("");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <Input
        aria-label={t("new-title")}
        value={title}
        onChange={(event) => changeTitle(event.target.value)}
      />
      <Button type="submit">{t("create")}</Button>
      {dialog}
    </form>
  );
}
