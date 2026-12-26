import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { searchArticlesQuery } from "@/features/articles/services/queries/search-articles-query";
import { PageHeader } from "@/shared/components/page-header";
import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";

const MAX_ARTICLES = 50;

interface ArticlesPageProps {
  params: Promise<{ locale: string }>;
}

export default async function ArticlesPage({ params }: ArticlesPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireModuleAccess("articles");
  const t = await getTranslations("articles");
  const articles = await searchArticlesQuery({
    limit: MAX_ARTICLES,
    offset: 0,
  });

  return (
    <div className="space-y-4">
      <PageHeader title={t("title")} />
      {articles.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      )}
      {articles.map(({ id, title, body }) => (
        <Card key={id}>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
          </CardHeader>
          <CardContent>{body}</CardContent>
        </Card>
      ))}
    </div>
  );
}
