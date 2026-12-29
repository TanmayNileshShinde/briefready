export type RequirementStatus = "confirmed" | "unclear" | "missing";

export type RequirementCategory =
  | "deliverable"
  | "feature"
  | "timeline"
  | "constraint"
  | "responsibility"
  | "tech";

export interface BriefItem {
  id: string;
  title: string;
  detail: string;
  category: RequirementCategory;
  status: RequirementStatus;
  sourceQuote: string | null;
  clarificationReason?: string;
  downgradedFrom?: "confirmed" | "unclear";
}

export interface DeliverableItem {
  id: string;
  title: string;
  status: "confirmed" | "to_be_confirmed";
  sourceQuote: string | null;
  done: boolean;
}

export interface ClientQuestion {
  id: string;
  priority: "high" | "medium" | "low";
  question: string;
  context: string;
}

export interface DraftBrief {
  projectTitle: string;
  summary: string;
  targetUsers: string;
  timeline: string;
  budgetAndHosting: string;
  acceptanceCriteria: string;
}

export interface VerificationStats {
  verifiedQuotes: number;
  downgradedItems: number;
  clarityScore: number;
}

export interface ThreadMessage {
  id: string;
  label: string;
  text: string;
  addedAt: number;
}

export interface BriefAnalysisResult {
  clientName?: string;
  engine: "nvidia" | "gemini" | "groq" | "deterministic";
  aiNotice?: string;
  originalRequest: string;
  threadMessages?: ThreadMessage[];
  confirmed: BriefItem[];
  unclear: BriefItem[];
  missing: BriefItem[];
  draftBrief: DraftBrief;
  deliverables: DeliverableItem[];
  clientQuestions: ClientQuestion[];
  clientReply?: string;
  verificationStats: VerificationStats;
}
