import type { BriefAnalysisResult } from "@/types/brief";

const ACTIVE_KEY = "briefready_active_result_v1";
const LIBRARY_KEY = "briefready_library_v1";

export interface SavedBriefEntry {
  id: string;
  savedAt: number;
  result: BriefAnalysisResult;
}

export function loadActiveBrief(): BriefAnalysisResult | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_KEY);
    return raw ? (JSON.parse(raw) as BriefAnalysisResult) : null;
  } catch {
    return null;
  }
}

export function saveActiveBrief(result: BriefAnalysisResult | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!result) {
      window.localStorage.removeItem(ACTIVE_KEY);
      return;
    }
    window.localStorage.setItem(ACTIVE_KEY, JSON.stringify(result));
  } catch {
    // ignore storage quota errors
  }
}

export function loadBriefLibrary(): SavedBriefEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LIBRARY_KEY);
    const parsed = raw ? (JSON.parse(raw) as SavedBriefEntry[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveToBriefLibrary(result: BriefAnalysisResult): SavedBriefEntry[] {
  const existing = loadBriefLibrary();
  const entry: SavedBriefEntry = {
    id: `brief-${Date.now()}`,
    savedAt: Date.now(),
    result,
  };
  const deduped = existing.filter(
    (item) => item.result.originalRequest.trim() !== result.originalRequest.trim()
  );
  const next = [entry, ...deduped].slice(0, 15);
  try {
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function removeFromBriefLibrary(id: string): SavedBriefEntry[] {
  const next = loadBriefLibrary().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function formatCleanBriefMarkdown(data: BriefAnalysisResult): string {
  const b = data.draftBrief;
  const deliverablesMd = data.deliverables
    .map(
      (d) =>
        `- [${d.done ? "x" : " "}] ${d.title} (${
          d.status === "confirmed" ? "Confirmed" : "To be confirmed"
        })`
    )
    .join("\n");
  const questionsMd = data.clientQuestions
    .map((q, i) => `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`)
    .join("\n");

  return [
    `# ${b.projectTitle}`,
    ``,
    `## Summary`,
    b.summary,
    ``,
    `## Target Users`,
    b.targetUsers,
    ``,
    `## Timeline`,
    b.timeline,
    ``,
    `## Budget & Hosting`,
    b.budgetAndHosting,
    ``,
    `## Acceptance Criteria`,
    b.acceptanceCriteria,
    ``,
    `## Deliverables Checklist`,
    deliverablesMd,
    ``,
    `## Questions for Client`,
    questionsMd,
  ].join("\n");
}

export function formatQuestionsMessage(data: BriefAnalysisResult): string {
  const lines = data.clientQuestions.map(
    (q, idx) => `${idx + 1}. ${q.question}`
  );
  return `Hi! Thanks for sharing the project details. Before we lock in the scope and timeline, could you please confirm a few quick points?\n\n${lines.join(
    "\n"
  )}\n\nOnce confirmed, I'll finalize the brief and kickoff plan.`;
}
