import { useFormatter } from "next-intl";

export function RequestAmount({ amountCents }: { amountCents: number }) {
  const format = useFormatter();
  return format.number(amountCents / 100, {
    style: "currency",
    currency: "EUR",
  });
}
