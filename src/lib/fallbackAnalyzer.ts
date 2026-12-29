import type { RawAnalysisShape } from "@/lib/quoteVerifier";
import type { BriefItem, ClientQuestion, DeliverableItem } from "@/types/brief";

const VAGUE_PATTERNS: Array<{ term: RegExp; reason: string; question: string }> = [
  {
    term: /\b(modern|sleek|clean|nice|cool|professional|aesthetic|good-looking)\b/i,
    reason: "Subjective visual term — does not specify brand colors, references, or layout.",
    question: "Could you share 2–3 reference websites or brand guidelines that match the style you want?",
  },
  {
    term: /\b(asap|quickly|fast|soon|urgent|urgently|right away|in a few days)\b/i,
    reason: "Ambiguous urgency — no concrete target launch date or milestone is defined.",
    question: "What is your exact target launch date or hard deadline for the first live version?",
  },
  {
    term: /\b(simple|basic|lightweight|minimal|easy)\b/i,
    reason: "Subjective scope term — 'simple' can mean 1 static page or a multi-user dashboard.",
    question: "Which exact pages or user flows must be included in v1, and what can wait for later?",
  },
  {
    term: /\b(scalable|secure|robust|high performance|fast loading)\b/i,
    reason: "Unbounded technical requirement — needs expected traffic or compliance targets.",
    question: "Roughly how many concurrent users do you expect at launch, and are there specific security/compliance needs?",
  },
  {
    term: /\b(affordable|cheap|reasonable|budget-friendly)\b/i,
    reason: "Undefined budget range — makes scoping and architecture choices ambiguous.",
    question: "What budget range have you allocated for this build and ongoing hosting/API costs?",
  },
];

export function buildDeterministicAnalysis(originalRequest: string): RawAnalysisShape {
  const sentences = originalRequest
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);

  const confirmed: Array<Partial<BriefItem>> = [];
  const unclear: Array<Partial<BriefItem>> = [];
  const missing: Array<Partial<BriefItem>> = [];
  const deliverables: Array<Partial<DeliverableItem>> = [];
  const clientQuestions: Array<Partial<ClientQuestion>> = [];

  // Extract explicit clauses with concrete nouns/actions
  const concreteHint =
    /\b(website|web app|app|landing page|dashboard|portal|store|shop|login|auth|payment|stripe|razorpay|form|contact|booking|admin|blog|pdf|chat|api|mobile|android|ios|pages?)\b/i;

  for (const sentence of sentences) {
    if (concreteHint.test(sentence) && confirmed.length < 6) {
      const snippet = sentence.length > 110 ? sentence.slice(0, 110).trim() : sentence;
      confirmed.push({
        title: snippet.length > 48 ? `${snippet.slice(0, 45)}...` : snippet,
        detail: `Explicitly requested: "${snippet}"`,
        category: /\b(by|deadline|before|week|month|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i.test(snippet)
          ? "timeline"
          : "deliverable",
        sourceQuote: snippet,
      });
      deliverables.push({
        title: snippet.length > 70 ? `${snippet.slice(0, 67)}...` : snippet,
        status: "confirmed",
        sourceQuote: snippet,
        done: false,
      });
    }
  }

  // Flag vague terms with exact matched substrings
  for (const pattern of VAGUE_PATTERNS) {
    const match = originalRequest.match(pattern.term);
    if (match && match[0]) {
      unclear.push({
        title: `Vague wording: "${match[0]}"`,
        detail: `The phrase "${match[0]}" is subjective and needs concrete definition.`,
        category: /asap|quickly|fast|soon|urgent/i.test(match[0]) ? "timeline" : "constraint",
        sourceQuote: match[0],
        clarificationReason: pattern.reason,
      });
      clientQuestions.push({
        priority: "high",
        question: pattern.question,
        context: `Clarifies "${match[0]}" in your request`,
      });
    }
  }

  // Check for commonly omitted decisions
  const hasTimeline = /\b(\d+\s*(days?|weeks?|months?)|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}\/\d{1,2})\b/i.test(
    originalRequest
  );
  const hasHosting = /\b(vercel|netlify|aws|host|hosting|domain|server|cloud|render|railway)\b/i.test(
    originalRequest
  );
  const hasContent = /\b(copy|text|images?|photos?|logo|figma|content|assets|branding)\b/i.test(
    originalRequest
  );
  const hasBudget = /(\$|₹|rs\.?|inr|usd|budget|price|cost|\d+k)/i.test(originalRequest);

  if (!hasTimeline) {
    missing.push({
      title: "Target Launch Date & Milestones",
      detail: "No specific deadline or review milestone date was mentioned.",
      category: "timeline",
    });
    if (!clientQuestions.some((q) => /deadline|launch date/i.test(q.question || ""))) {
      clientQuestions.push({
        priority: "high",
        question: "What is your target launch date, and when would you like to review the first draft?",
        context: "Required to plan sprint milestones",
      });
    }
  }

  if (!hasContent) {
    missing.push({
      title: "Content, Copy & Brand Assets Ownership",
      detail: "Unclear who will provide text copy, logos, product images, or UI designs.",
      category: "responsibility",
    });
    clientQuestions.push({
      priority: "medium",
      question: "Will you provide the text copy, logo, and images, or should we use placeholder content initially?",
      context: "Prevents kickoff delays waiting for assets",
    });
  }

  if (!hasHosting) {
    missing.push({
      title: "Hosting, Domain & Deployment Ownership",
      detail: "No hosting provider, custom domain, or account ownership was specified.",
      category: "tech",
    });
    clientQuestions.push({
      priority: "medium",
      question: "Do you already have a domain and hosting account, or should we deploy under your preferred provider?",
      context: "Needed before production handoff",
    });
  }

  if (!hasBudget) {
    missing.push({
      title: "Budget & Revision Cap",
      detail: "No budget ceiling or included revision count was stated.",
      category: "constraint",
    });
  }

  missing.push({
    title: "Acceptance Criteria & Sign-Off",
    detail: "No definition of what constitutes final approval and project completion.",
    category: "responsibility",
  });

  if (deliverables.length === 0) {
    deliverables.push({
      title: "Core project deliverable — To be confirmed",
      status: "to_be_confirmed",
      sourceQuote: null,
      done: false,
    });
  }
  deliverables.push({
    title: "Hosting & domain setup — To be confirmed",
    status: "to_be_confirmed",
    sourceQuote: null,
    done: false,
  });
  deliverables.push({
    title: "Final content & asset integration — To be confirmed",
    status: "to_be_confirmed",
    sourceQuote: null,
    done: false,
  });

  if (clientQuestions.length < 4) {
    clientQuestions.push({
      priority: "low",
      question: "Who will be the single point of contact for feedback and final sign-off?",
      context: "Keeps review cycles fast",
    });
  }

  return {
    confirmed,
    unclear,
    missing,
    draftBrief: {
      projectTitle: "Project Brief (Draft — Zero-Assumption Review)",
      summary:
        confirmed.length > 0
          ? `Confirmed scope based strictly on client request: ${confirmed
              .slice(0, 2)
              .map((c) => c.sourceQuote)
              .join("; ")}. Unresolved items remain marked To be confirmed.`
          : "To be confirmed — request contains insufficient concrete scope details.",
      targetUsers: "To be confirmed",
      timeline: hasTimeline ? "Mentioned in request (verify exact date)" : "To be confirmed",
      budgetAndHosting: hasHosting || hasBudget ? "Partially mentioned — verify details" : "To be confirmed",
      acceptanceCriteria: "To be confirmed",
    },
    deliverables,
    clientQuestions: clientQuestions.slice(0, 6),
  };
}
