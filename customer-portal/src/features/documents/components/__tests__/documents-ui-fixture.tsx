import type { ComponentProps, ReactNode } from "react";
import { render } from "@testing-library/react";
import coreMessages from "@/app/messages/en.json";
import uploadsMessages from "@/features/uploads/i18n/en.json";
import { ServiceModeProvider } from "@/shared/components/service-mode/service-mode-provider";
import { TimezoneProvider } from "@/shared/components/timezone/timezone-provider";
import { TestIntlProvider } from "@/test/intl";
import documentsMessages from "../../i18n/en.json";

const messages = {
  ...coreMessages,
  uploads: uploadsMessages,
  documents: documentsMessages,
};

const router = {
  refresh: () => undefined,
  push: () => undefined,
  replace: () => undefined,
};

export const routing = {
  useRouter: () => router,
  usePathname: () => "/documents",
  Link: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
};

export const navigation = {
  useRouter: () => router,
  usePathname: () => "/documents",
  useSearchParams: () => new URLSearchParams(),
};

export function renderInApp(children: ReactNode) {
  return render(
    <TestIntlProvider locale="en" messages={messages} timeZone="UTC">
      <TimezoneProvider timezone="UTC">
        <ServiceModeProvider
          active={false}
          organizationId="0190a000-0000-7000-8000-00000000a001"
          organizationName="Acme"
        >
          {children}
        </ServiceModeProvider>
      </TimezoneProvider>
    </TestIntlProvider>,
  );
}
