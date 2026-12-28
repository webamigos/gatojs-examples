import { defineWorkflows, registered } from "@/features/workflows/register";
import { requestWorkflow } from "./request-workflow";

export const workflows = defineWorkflows([
  registered({
    workflow: requestWorkflow,
    labelKey: "request",
    event: "requests.request-transitioned",
    describe: ({ id, number, title }) => ({
      label: `${number} · ${title}`,
      href: `/requests/${id}`,
    }),
    where: ({ userId }) =>
      userId === null
        ? {}
        : { OR: [{ createdById: null }, { createdById: { not: userId } }] },
  }),
]);
