"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/routing";
import { BusyButton } from "@/shared/components/busy-button";
import { useServiceModeAction } from "@/shared/components/service-mode/use-service-mode-action";
import type { Decision } from "../contracts/request.schemas";
import { decideRequestCommand } from "../services/commands/decide-request-command";

interface DecisionButtonsProps {
  requestId: string;
  number: string;
}

export function DecisionButtons({ requestId, number }: DecisionButtonsProps) {
  const t = useTranslations("requests");
  const te = useTranslations("errors");
  const router = useRouter();
  const { run, dialog } = useServiceModeAction();
  const [busy, setBusy] = useState(false);

  async function decide(decision: Decision) {
    setBusy(true);
    try {
      const result = await run(decideRequestCommand, { requestId, decision });
      if (result === null) {
        return;
      }
      if (result.success) {
        toast.success(t("decided-success", { number }));
      } else {
        toast.error(result.error ?? te("generic"));
      }
      router.refresh();
    } catch {
      toast.error(te("connection"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex gap-2">
      <BusyButton
        size="sm"
        disabled={busy}
        aria-label={t("approve-label", { number })}
        onClick={() => decide("APPROVED")}
      >
        {t("approve")}
      </BusyButton>
      <BusyButton
        size="sm"
        variant="outline"
        disabled={busy}
        aria-label={t("reject-label", { number })}
        onClick={() => decide("REJECTED")}
      >
        {t("reject")}
      </BusyButton>
      {dialog}
    </div>
  );
}
