import { listDocumentsQuery } from "../services/queries/list-documents-query";
import { LatestDocuments } from "./latest-documents";

export default async function LatestDocumentsSlot() {
  const { items } = await listDocumentsQuery({});
  return <LatestDocuments documents={items} />;
}
