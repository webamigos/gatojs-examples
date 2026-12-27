import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/i18n/routing";
import type { DocumentRow } from "../contracts/document.types";
import { DocumentDate, DocumentKindBadge } from "./document-details";

const LATEST_COUNT = 5;

interface LatestDocumentsProps {
  documents: DocumentRow[];
}

export function LatestDocuments({ documents }: LatestDocumentsProps) {
  const t = useTranslations("documents");
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("latest")}</h2>
        </CardTitle>
        <CardAction>
          <Link
            href="/documents"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {t("all")}
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {documents.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <ul className="divide-y">
            {documents.slice(0, LATEST_COUNT).map((document) => (
              <li
                key={document.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5"
              >
                <a
                  href={document.fileUrl}
                  download={document.fileName}
                  className="min-w-0 grow font-medium max-sm:basis-full wrap-anywhere underline-offset-4 hover:underline"
                >
                  {document.title}
                </a>
                <DocumentKindBadge kind={document.kind} />
                <span className="text-muted-foreground sm:w-24 sm:text-right">
                  <DocumentDate date={document.date} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
