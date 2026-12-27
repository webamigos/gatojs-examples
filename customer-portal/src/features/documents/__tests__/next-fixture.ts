import { createTranslator } from "next-intl";
import coreMessages from "@/app/messages/en.json";
import uploadsMessages from "@/features/uploads/i18n/en.json";
import documentsMessages from "../i18n/en.json";

const messages = {
  ...coreMessages,
  uploads: uploadsMessages,
  documents: documentsMessages,
};

export const englishIntl = {
  getLocale: async () => "en",
  setRequestLocale: () => undefined,
  getTranslations: async (namespace: string) =>
    createTranslator({
      locale: "en",
      messages,
      namespace: namespace as never,
    }),
};

export const routingThatRedirects = {
  redirect: ({ href }: { href: string }) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), {
      digest: `NEXT_REDIRECT;replace;${href};307;`,
    });
  },
};
