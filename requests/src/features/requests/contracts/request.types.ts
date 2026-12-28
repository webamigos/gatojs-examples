import type { PurchaseRequest } from "@/generated/prisma/client";
import type {
  StatusView,
  TransitionView,
} from "@/features/workflows/contracts/status-view.types";

export interface RequestWithAuthor extends PurchaseRequest {
  createdBy: { name: string } | null;
}

export interface RequestRow {
  id: string;
  number: string;
  title: string;
  amountCents: number;
  authorName: string | null;
  createdAt: Date;
  status: string;
  statusView: StatusView;
  approvalNote?: string;
  transitions: TransitionView[];
}

export interface CreatedRequest {
  id: string;
  number: string;
}
