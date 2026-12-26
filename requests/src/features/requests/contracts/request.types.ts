export type RequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface RequestRow {
  id: string;
  number: string;
  title: string;
  amountCents: number;
  status: RequestStatus;
  authorName: string | null;
  createdAt: Date;
}

export interface CreatedRequest {
  id: string;
  number: string;
}
