"use client";

import { useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  STAFF_DOCUMENT_KINDS,
  type StaffDocumentKind,
} from "../contracts/document-kinds";

interface KindSelectProps {
  labelId: string;
  value: StaffDocumentKind;
  onChange: (kind: StaffDocumentKind) => void;
}

export function KindSelect({ labelId, value, onChange }: KindSelectProps) {
  const t = useTranslations("documents");
  return (
    <Select
      value={value}
      onValueChange={(kind) => {
        if (kind !== null) {
          onChange(kind);
        }
      }}
    >
      <SelectTrigger className="w-full" aria-labelledby={labelId}>
        <span className="min-w-0 truncate">{t(`kind-${value}`)}</span>
      </SelectTrigger>
      <SelectContent>
        {STAFF_DOCUMENT_KINDS.map((kind) => (
          <SelectItem key={kind} value={kind}>
            {t(`kind-${kind}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
