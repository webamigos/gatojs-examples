import {
  defineContribution,
  type SlotContribution,
} from "@/shared/lib/modules/slots";

export const slots: SlotContribution[] = [
  defineContribution("dashboard.sections", {
    id: "documents.latest",
    priority: 100,
    component: () => import("./components/latest-documents-slot"),
  }),
];
