import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/shared/components/page-header";
import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";

interface DocumentsPageProps {
  params: Promise<{ locale: string }>;
}

export default async function DocumentsPage({ params }: DocumentsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireModuleAccess("documents");
  const t = await getTranslations("documents");

  return (
    <div className="space-y-4">
      <PageHeader title={t("title")} />
      <p className="text-sm text-muted-foreground">{t("empty")}</p>
    </div>
  );
}
