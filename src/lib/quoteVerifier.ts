import type {
  BriefAnalysisResult,
  BriefItem,
  ClientQuestion,
  DeliverableItem,
  DraftBrief,
  RequirementCategory,
} from "@/types/brief";

const VALID_CATEGORIES = new Set<RequirementCategory>([
  "deliverable",
  "feature",
  "timeline",
  "constraint",
  "responsibility",
  "tech",
]);

function normalizeQuotes(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"');
}

/**
 * Finds the exact verbatim substring in `originalText` matching `candidateQuote`.
 * Returns null if the quote does not genuinely appear in `originalText`.
 */
export function findExactQuoteInSource(
  originalText: string,
  candidateQuote: string | null | undefined
): string | null {
  if (!candidateQuote || typeof candidateQuote !== "string") return null;
  const trimmed = candidateQuote.trim().replace(/^["']+|["']+$/g, "").trim();
  if (trimmed.length < 2) return null;

  // 1. Direct exact match
  const directIdx = originalText.indexOf(trimmed);
  if (directIdx !== -1) {
    return originalText.slice(directIdx, directIdx + trimmed.length);
  }

  // 2. Case-insensitive match preserving original casing from source
  const normSource = normalizeQuotes(originalText);
  const normQuote = normalizeQuotes(trimmed);
  const lowerIdx = normSource.toLowerCase().indexOf(normQuote.toLowerCase());
  if (lowerIdx !== -1) {
    return originalText.slice(lowerIdx, lowerIdx + normQuote.length);
  }

  return null;
}

function sanitizeCategory(raw: unknown): RequirementCategory {
  if (typeof raw === "string" && VALID_CATEGORIES.has(raw as RequirementCategory)) {
    return raw as RequirementCategory;
  }
  return "feature";
}

function makeId(prefix: string, idx: number): string {
  return `${prefix}-${idx + 1}`;
}

export interface RawAnalysisShape {
  confirmed?: Array<Partial<BriefItem>>;
  unclear?: Array<Partial<BriefItem>>;
  missing?: Array<Partial<BriefItem>>;
  draftBrief?: Partial<DraftBrief>;
  deliverables?: Array<Partial<DeliverableItem>>;
  clientQuestions?: Array<Partial<ClientQuestion>>;
  clientReply?: string;
}

/**
 * Programmatic 2nd-stage validation:
 * Ensures every Confirmed and Unclear item is strictly grounded in an exact
 * substring of `originalRequest`. Any ungrounded item is downgraded to Missing.
 */
export function verifyAndNormalizeAnalysis(
  originalRequest: string,
  raw: RawAnalysisShape,
  engine: BriefAnalysisResult["engine"]
): BriefAnalysisResult {
  const confirmed: BriefItem[] = [];
  const unclear: BriefItem[] = [];
  const missing: BriefItem[] = [];
  let verifiedQuotes = 0;
  let downgradedItems = 0;

  const rawConfirmed = Array.isArray(raw.confirmed) ? raw.confirmed : [];
  rawConfirmed.forEach((item, idx) => {
    const title = String(item?.title || "Requirement").trim();
    const detail = String(item?.detail || title).trim();
    const category = sanitizeCategory(item?.category);
    const exactQuote = findExactQuoteInSource(originalRequest, item?.sourceQuote);

    if (exactQuote) {
      verifiedQuotes++;
      confirmed.push({
        id: item?.id ? String(item.id) : makeId("conf", idx),
        title,
        detail,
        category,
        status: "confirmed",
        sourceQuote: exactQuote,
      });
    } else {
      downgradedItems++;
      missing.push({
        id: makeId("miss-dg", missing.length),
        title,
        detail: `${detail} (Downgraded to Missing: no exact quote found in original request.)`,
        category,
        status: "missing",
        sourceQuote: null,
        downgradedFrom: "confirmed",
      });
    }
  });

  const rawUnclear = Array.isArray(raw.unclear) ? raw.unclear : [];
  rawUnclear.forEach((item, idx) => {
    const title = String(item?.title || "Ambiguous wording").trim();
    const detail = String(item?.detail || title).trim();
    const category = sanitizeCategory(item?.category);
    const exactQuote = findExactQuoteInSource(originalRequest, item?.sourceQuote);

    if (exactQuote) {
      verifiedQuotes++;
      unclear.push({
        id: item?.id ? String(item.id) : makeId("unc", idx),
        title,
        detail,
        category,
        status: "unclear",
        sourceQuote: exactQuote,
        clarificationReason: item?.clarificationReason
          ? String(item.clarificationReason).trim()
          : "Subjective or ambiguous wording needs measurable criteria.",
      });
    } else {
      downgradedItems++;
      missing.push({
        id: makeId("miss-dg", missing.length),
        title,
        detail: `${detail} (Downgraded to Missing: no exact quote found in original request.)`,
        category,
        status: "missing",
        sourceQuote: null,
        downgradedFrom: "unclear",
      });
    }
  });

  const rawMissing = Array.isArray(raw.missing) ? raw.missing : [];
  rawMissing.forEach((item, idx) => {
    const title = String(item?.title || "Unspecified decision").trim();
    const detail = String(item?.detail || title).trim();
    missing.push({
      id: item?.id ? String(item.id) : makeId("miss", idx),
      title,
      detail,
      category: sanitizeCategory(item?.category),
      status: "missing",
      sourceQuote: null,
    });
  });

  const rawDeliverables = Array.isArray(raw.deliverables) ? raw.deliverables : [];
  const deliverables: DeliverableItem[] = rawDeliverables.map((d, idx) => {
    const exactQuote = findExactQuoteInSource(originalRequest, d?.sourceQuote);
    const status =
      d?.status === "confirmed" && exactQuote ? "confirmed" : "to_be_confirmed";
    return {
      id: d?.id ? String(d.id) : makeId("deliv", idx),
      title: String(d?.title || "Deliverable item").trim(),
      status,
      sourceQuote: exactQuote,
      done: Boolean(d?.done),
    };
  });

  const rawQuestions = Array.isArray(raw.clientQuestions) ? raw.clientQuestions : [];
  const clientQuestions: ClientQuestion[] = rawQuestions
    .slice(0, 8)
    .map((q, idx) => {
      const priority =
        q?.priority === "high" || q?.priority === "medium" || q?.priority === "low"
          ? q.priority
          : idx < 2
            ? "high"
            : idx < 4
              ? "medium"
              : "low";
      return {
        id: q?.id ? String(q.id) : makeId("q", idx),
        priority,
        question: String(q?.question || "").trim(),
        context: String(q?.context || "Clarifies open scope before build").trim(),
      };
    })
    .filter((q) => q.question.length > 0);

  const fallbackTbc = "To be confirmed";
  const draftBrief: DraftBrief = {
    projectTitle: String(raw.draftBrief?.projectTitle || "Untitled Project Brief").trim(),
    summary: String(raw.draftBrief?.summary || fallbackTbc).trim(),
    targetUsers: String(raw.draftBrief?.targetUsers || fallbackTbc).trim(),
    timeline: String(raw.draftBrief?.timeline || fallbackTbc).trim(),
    budgetAndHosting: String(raw.draftBrief?.budgetAndHosting || fallbackTbc).trim(),
    acceptanceCriteria: String(raw.draftBrief?.acceptanceCriteria || fallbackTbc).trim(),
  };

  const totalSignals = confirmed.length + unclear.length + missing.length;
  const clarityScore =
    totalSignals === 0
      ? 0
      : Math.round((confirmed.length / (confirmed.length + unclear.length * 0.7 + missing.length)) * 100);

  const clientReply =
    typeof raw.clientReply === "string" && raw.clientReply.trim().length > 0
      ? raw.clientReply.trim()
      : undefined;

  return {
    engine,
    originalRequest,
    confirmed,
    unclear,
    missing,
    draftBrief,
    deliverables,
    clientQuestions,
    clientReply,
    verificationStats: {
      verifiedQuotes,
      downgradedItems,
      clarityScore: Math.max(5, Math.min(100, clarityScore)),
    },
  };
}
