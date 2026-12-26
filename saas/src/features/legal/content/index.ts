export const legalDocuments = {
  terms: {
    pl: () => import("./terms.pl"),
    en: () => import("./terms.en"),
    de: () => import("./terms.de"),
  },
  privacy: {
    pl: () => import("./privacy.pl"),
    en: () => import("./privacy.en"),
    de: () => import("./privacy.de"),
  },
};
