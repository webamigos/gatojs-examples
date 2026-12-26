import { z } from "zod";

export const TITLE_MAX_LENGTH = 200;

const AMOUNT_PATTERN = /^\d{1,7}(?:[.,]\d{1,2})?$/;

export function toCents(amount: string): number {
  return Math.round(Number(amount.replace(",", ".")) * 100);
}

export const createRequestSchema = z.object({
  title: z.string().trim().min(1).max(TITLE_MAX_LENGTH),
  // WHY: runCommand parses the input again after the hooks of other modules, so the
  // amount stays a text here and the command turns it into cents.
  amount: z
    .string()
    .trim()
    .regex(AMOUNT_PATTERN)
    .refine((amount) => toCents(amount) > 0),
});

export const decideRequestSchema = z.object({
  requestId: z.uuid(),
  decision: z.enum(["APPROVED", "REJECTED"]),
});

export type DecideRequestInput = z.input<typeof decideRequestSchema>;
export type Decision = DecideRequestInput["decision"];
