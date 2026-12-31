import { connectAiAppOnce, consentUrl } from "./ai-app.mjs";

const rejectOptionalCookies = {
  type: "clickIfVisible",
  selector: "button:has-text('Reject all')",
};

export const shots = {
  minimal: [
    { name: "users", url: "/users", user: "admin@example.com" },
    { name: "dashboard", url: "/dashboard", user: "basia@example.com" },
    {
      name: "sign-in",
      url: "/sign-in",
      actions: [
        {
          type: "fill",
          selector: "input[type=email]",
          value: "anna@example.com",
        },
      ],
    },
  ],
  requests: [
    {
      name: "request-history",
      url: "/requests",
      user: "admin@example.com",
      actions: [
        { type: "click", selector: "tr:has-text('Two cargo vans') a" },
        { type: "waitFor", selector: "text=History" },
      ],
    },
    { name: "waiting-for-me", url: "/waiting", user: "priya@example.com" },
    {
      name: "approve-dialog",
      url: "/waiting",
      user: "priya@example.com",
      actions: [
        { type: "click", selector: "tr:has-text('Forklift battery') a" },
        { type: "click", selector: "button:has-text('Change status')" },
        { type: "click", selector: "[role=menuitem]:has-text('Approve')" },
        { type: "waitFor", selector: "[role=dialog]" },
      ],
    },
  ],
  "sales-dashboard": [
    { name: "sales", url: "/sales?period=90d", user: "admin@example.com" },
    {
      name: "sales-lists",
      url: "/sales?period=90d",
      user: "admin@example.com",
      actions: [
        {
          type: "scrollTo",
          selector: "ol[aria-label='Best products'] li:last-child",
        },
      ],
    },
    {
      name: "branch-manager",
      url: "/sales?period=90d",
      user: "pavel@example.com",
    },
  ],
  "customer-portal": [
    {
      name: "customer-documents",
      url: "/documents",
      user: "carol@example.com",
      actions: [rejectOptionalCookies],
    },
    {
      name: "staff-documents",
      url: "/documents",
      user: "anna@example.com",
      actions: [rejectOptionalCookies],
    },
    {
      name: "customer-switcher",
      url: "/dashboard",
      user: "anna@example.com",
      actions: [
        rejectOptionalCookies,
        {
          type: "click",
          selector: "aside [data-slot=dropdown-menu-trigger]:has-text('Acme')",
        },
        { type: "waitFor", selector: "[role=menu]" },
      ],
    },
  ],
  "python-backend": [
    { name: "reports", url: "/reports", user: "anna@example.com" },
  ],
  "ai-assistant": [
    { name: "articles", url: "/articles", user: "anna@example.com" },
    { name: "connect-ai-app", url: consentUrl, user: "anna@example.com" },
    {
      name: "connected-apps",
      url: "/account",
      user: "anna@example.com",
      prepare: connectAiAppOnce,
      actions: [
        { type: "scrollTo", selector: "button:has-text('Disconnect')" },
      ],
    },
  ],
};
