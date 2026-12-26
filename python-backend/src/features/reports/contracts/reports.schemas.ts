import { z } from "zod";

export const reportSchema = z.object({
  id: z.string(),
  title: z.string(),
});

export type Report = z.output<typeof reportSchema>;

export const createReportSchema = z.object({
  requestId: z.uuid(),
  title: z.string().min(1).max(200),
});
