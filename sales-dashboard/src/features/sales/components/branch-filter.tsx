"use client";

import { useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { useListUrlParams } from "@/shared/hooks/use-list-url-params";
import { cn } from "@/shared/lib/utils";
import type { BranchName } from "../contracts/sales.types";
import { SALES_PATH } from "../sales-address";

const EVERY_BRANCH = "all";

interface BranchFilterProps {
  branches: readonly BranchName[];
  chosen: BranchName | null;
  className?: string;
}

export function BranchFilter({
  branches,
  chosen,
  className,
}: BranchFilterProps) {
  const t = useTranslations("sales");
  const { setFilter } = useListUrlParams(SALES_PATH);

  return (
    <Select
      value={chosen?.id ?? EVERY_BRANCH}
      onValueChange={(value) => setFilter("branch", value ?? EVERY_BRANCH)}
    >
      <SelectTrigger
        aria-label={t("branch")}
        className={cn(
          "w-full sm:w-44 pointer-coarse:data-[size=default]:h-10",
          className,
        )}
      >
        <span className="min-w-0 truncate">
          {chosen?.name ?? t("branch-all")}
        </span>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={EVERY_BRANCH}>{t("branch-all")}</SelectItem>
        {branches.map(({ id, name }) => (
          <SelectItem key={id} value={id}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
