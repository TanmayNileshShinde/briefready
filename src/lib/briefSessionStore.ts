import type { BriefAnalysisResult } from "@/types/brief";

const ACTIVE_KEY = "briefready_active_result_v1";
const LIBRARY_KEY = "briefready_library_v1";
const CLIENTS_KEY = "briefready_clients_v1";
const ACTIVE_CLIENT_KEY = "briefready_active_client_v1";

export const DEFAULT_CLIENTS = [
  "Sweet Crust Bakery",
  "Acme HR Team",
  "Urban Loom Store",
];

export interface SavedBriefEntry {
  id: string;
  clientName: string;
  savedAt: number;
  result: BriefAnalysisResult;
}

export function loadClients(): string[] {
  if (typeof window === "undefined") return DEFAULT_CLIENTS;
  try {
    const raw = window.localStorage.getItem(CLIENTS_KEY);
    if (!raw) return DEFAULT_CLIENTS;
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CLIENTS;
  } catch {
    return DEFAULT_CLIENTS;
  }
}

export function addClient(name: string): string[] {
  const trimmed = name.trim();
  if (!trimmed) return loadClients();
  const existing = loadClients();
  if (existing.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
    return existing;
  }
  const next = [trimmed, ...existing];
  try {
    window.localStorage.setItem(CLIENTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadActiveClient(): string {
  if (typeof window === "undefined") return DEFAULT_CLIENTS[0];
  try {
    return window.localStorage.getItem(ACTIVE_CLIENT_KEY) || DEFAULT_CLIENTS[0];
  } catch {
    return DEFAULT_CLIENTS[0];
  }
}

export function saveActiveClient(name: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACTIVE_CLIENT_KEY, name);
  } catch {
    // ignore
  }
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
    // ignore
  }
}

export function loadBriefLibrary(): SavedBriefEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LIBRARY_KEY);
    const parsed = raw ? (JSON.parse(raw) as SavedBriefEntry[]) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((entry) => ({
      ...entry,
      clientName: entry.clientName || entry.result?.clientName || "General Client",
    }));
  } catch {
    return [];
  }
}

export function saveToBriefLibrary(
  result: BriefAnalysisResult,
  clientName: string
): SavedBriefEntry[] {
  const cleanClient = clientName.trim() || "General Client";
  const existing = loadBriefLibrary();
  const entry: SavedBriefEntry = {
    id: `brief-${Date.now()}`,
    clientName: cleanClient,
    savedAt: Date.now(),
    result: { ...result, clientName: cleanClient },
  };
  const deduped = existing.filter(
    (item) =>
      !(
        item.clientName === cleanClient &&
        item.result.originalRequest.trim() === result.originalRequest.trim()
      )
  );
  const next = [entry, ...deduped].slice(0, 30);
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
  const clientLine = data.clientName ? `**Client:** ${data.clientName}\n\n` : "";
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
    `${clientLine}## Summary`,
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
  if (data.clientReply && data.clientReply.trim().length > 0) {
    return data.clientReply.trim();
  }
  const lines = data.clientQuestions.map(
    (q, idx) => `${idx + 1}. ${q.question}`
  );
  return `Hi! Thanks for sharing the project details. Before we lock in the scope and timeline, could you please confirm a few quick points?\n\n${lines.join(
    "\n"
  )}\n\nOnce confirmed, I'll finalize the brief and kickoff plan.`;
}
