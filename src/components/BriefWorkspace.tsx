"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUp,
  Check,
  CheckCircle2,
  ClipboardCopy,
  FileText,
  FolderOpen,
  HelpCircle,
  ListChecks,
  Loader2,
  MessageSquareText,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import type { BriefAnalysisResult, BriefItem, DeliverableItem } from "@/types/brief";
import { SAMPLE_REQUESTS } from "@/lib/sampleRequests";
import { HighlightedSource } from "@/components/HighlightedSource";

type ActiveTab = "classification" | "brief" | "deliverables" | "questions";
type RightTab = "evidence" | "export";

export function BriefWorkspace() {
  const [requestText, setRequestText] = useState(SAMPLE_REQUESTS[0].text);
  const [sampleFilter, setSampleFilter] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BriefAnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("classification");
  const [rightTab, setRightTab] = useState<RightTab>("evidence");
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [newDeliverableText, setNewDeliverableText] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [strictQuoteCheck, setStrictQuoteCheck] = useState(true);
  const [placeholderFirst, setPlaceholderFirst] = useState(true);
  const [priorityRanking, setPriorityRanking] = useState(true);

  const filteredSamples = useMemo(() => {
    const q = sampleFilter.trim().toLowerCase();
    if (!q) return SAMPLE_REQUESTS;
    return SAMPLE_REQUESTS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.channel.toLowerCase().includes(q) ||
        s.text.toLowerCase().includes(q)
    );
  }, [sampleFilter]);

  const handleAnalyze = async (overrideText?: string) => {
    const textToAnalyze = (overrideText ?? requestText).trim();
    if (textToAnalyze.length < 10) {
      setError("Please paste at least 10 characters of a client request.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setActiveQuote(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestText: textToAnalyze }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to analyze request.");
        return;
      }
      setResult(data as BriefAnalysisResult);
    } catch {
      setError("Network error while analyzing request. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      setError("Unable to copy to clipboard in this browser.");
    }
  };

  const formatCleanBriefMarkdown = (data: BriefAnalysisResult): string => {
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
  };

  const formatQuestionsMessage = (data: BriefAnalysisResult): string => {
    const lines = data.clientQuestions.map(
      (q, idx) => `${idx + 1}. ${q.question}`
    );
    return `Hi! Thanks for sharing the project details. Before we lock in the scope and timeline, could you please confirm a few quick points?\n\n${lines.join(
      "\n"
    )}\n\nOnce confirmed, I'll finalize the brief and kickoff plan.`;
  };

  const updateDraftField = (
    field: keyof BriefAnalysisResult["draftBrief"],
    value: string
  ) => {
    setResult((prev) =>
      prev
        ? {
            ...prev,
            draftBrief: {
              ...prev.draftBrief,
              [field]: value,
            },
          }
        : prev
    );
  };

  const toggleDeliverable = (id: string) => {
    setResult((prev) =>
      prev
        ? {
            ...prev,
            deliverables: prev.deliverables.map((d) =>
              d.id === id ? { ...d, done: !d.done } : d
            ),
          }
        : prev
    );
  };

  const updateDeliverableTitle = (id: string, title: string) => {
    setResult((prev) =>
      prev
        ? {
            ...prev,
            deliverables: prev.deliverables.map((d) =>
              d.id === id ? { ...d, title } : d
            ),
          }
        : prev
    );
  };

  const removeDeliverable = (id: string) => {
    setResult((prev) =>
      prev
        ? {
            ...prev,
            deliverables: prev.deliverables.filter((d) => d.id !== id),
          }
        : prev
    );
  };

  const addDeliverable = () => {
    const trimmed = newDeliverableText.trim();
    if (!trimmed || !result) return;
    const item: DeliverableItem = {
      id: `deliv-custom-${Date.now()}`,
      title: trimmed,
      status: "to_be_confirmed",
      sourceQuote: null,
      done: false,
    };
    setResult({
      ...result,
      deliverables: [...result.deliverables, item],
    });
    setNewDeliverableText("");
  };

  const updateQuestionText = (id: string, question: string) => {
    setResult((prev) =>
      prev
        ? {
            ...prev,
            clientQuestions: prev.clientQuestions.map((q) =>
              q.id === id ? { ...q, question } : q
            ),
          }
        : prev
    );
  };

  const engineLabel = result
    ? result.engine === "nvidia"
      ? "Nemotron 3.5"
      : result.engine === "gemini"
        ? "Gemini 2.5"
        : result.engine === "groq"
          ? "Llama 3.3"
          : "Deterministic"
    : "Nemotron 3.5";

  const renderClassificationGroup = (
    title: string,
    items: BriefItem[],
    tone: "mint" | "amber" | "coral",
    emptyLabel: string
  ) => {
    const toneStyles = {
      mint: {
        dot: "bg-[#48FFA4]",
        pill: "border-[#48FFA4]/30 bg-[#48FFA4]/10 text-[#48FFA4]",
        quote: "border-[#48FFA4]/25 bg-[#48FFA4]/5 text-[#A7F3D0]",
      },
      amber: {
        dot: "bg-amber-400",
        pill: "border-amber-400/30 bg-amber-400/10 text-amber-300",
        quote: "border-amber-400/25 bg-amber-400/5 text-amber-200",
      },
      coral: {
        dot: "bg-[#FF6E5B]",
        pill: "border-[#FF6E5B]/30 bg-[#FF6E5B]/10 text-[#FF8F80]",
        quote: "border-[#FF6E5B]/25 bg-[#FF6E5B]/5 text-[#FFB4AA]",
      },
    }[tone];

    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${toneStyles.dot}`} />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#D8DAE5]">
              {title}
            </h3>
          </div>
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${toneStyles.pill}`}
          >
            {items.length}
          </span>
        </div>

        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-xs text-[#9CA3B4]">
            {emptyLabel}
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                onMouseEnter={() =>
                  item.sourceQuote && setActiveQuote(item.sourceQuote)
                }
                onMouseLeave={() => setActiveQuote(null)}
                className="rounded-xl border border-white/10 bg-[#181622]/90 p-3.5 transition-colors duration-150 hover:border-white/25"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-white">{item.title}</p>
                  <span className="shrink-0 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-[#B8BED0]">
                    {item.category}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#B8BED0]">
                  {item.detail}
                </p>
                {item.clarificationReason && (
                  <p className="mt-1.5 text-xs text-amber-300/90">
                    Why clarify: {item.clarificationReason}
                  </p>
                )}
                {item.sourceQuote && (
                  <div
                    className={`mt-2 rounded-lg border px-2.5 py-1.5 font-mono text-xs ${toneStyles.quote}`}
                  >
                    &ldquo;{item.sourceQuote}&rdquo;
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: "classification",
      label: "3-Way Review",
      icon: <AlertTriangle className="h-4 w-4" />,
      count: result
        ? result.confirmed.length + result.unclear.length + result.missing.length
        : undefined,
    },
    {
      id: "brief",
      label: "Editable Brief",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      id: "deliverables",
      label: "Deliverables",
      icon: <ListChecks className="h-4 w-4" />,
      count: result ? result.deliverables.length : undefined,
    },
    {
      id: "questions",
      label: "Client Questions",
      icon: <HelpCircle className="h-4 w-4" />,
      count: result ? result.clientQuestions.length : undefined,
    },
  ];

  return (
    <div className="min-h-screen bg-[#0D0C12] p-2.5 sm:p-4 text-white">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-3.5 lg:grid-cols-12">
        {/* LEFT SIDEBAR: Brand, Navigation & Sample Requests */}
        <aside className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#161316] p-4 lg:col-span-3">
          {/* Subtle top-left indigo glow */}
          <div className="pointer-events-none absolute -left-12 -top-12 h-40 w-40 rounded-full bg-[#4C4CC4]/25 blur-3xl" />

          <div className="relative space-y-5">
            {/* Brand Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4C4CC4] text-white shadow-[0_0_20px_rgba(76,76,196,0.45)]">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <span className="text-base font-semibold tracking-tight text-white">
                  BriefReady
                </span>
              </div>
              <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-[#8E92A4]">
                v2.0
              </span>
            </div>

            {/* Team / Guest Status Row */}
            <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#4C4CC4] to-[#FF6E5B] text-[11px] font-bold text-white">
                  TT
                </div>
                <div>
                  <p className="text-xs font-medium text-white">team tara</p>
                  <p className="text-[10px] text-[#48FFA4]">Public • No Sign-In</p>
                </div>
              </div>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3B4]" />
              <input
                type="text"
                value={sampleFilter}
                onChange={(e) => setSampleFilter(e.target.value)}
                aria-label="Search sample briefs"
                placeholder="Search sample briefs..."
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-xs text-white placeholder:text-[#9CA3B4] focus:border-[#4C4CC4]"
              />
            </div>

            {/* Primary Navigation */}
            <div className="space-y-1.5">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-widest text-[#9CA3B4]">
                Workspace
              </p>
              <nav aria-label="Workspace sections" className="space-y-1">
                {navItems.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors duration-150 ${
                        isActive
                          ? "bg-white/10 text-white"
                          : "text-[#B8BED0] hover:bg-white/[0.05] hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span aria-hidden="true">{item.icon}</span>
                        {item.label}
                      </span>
                      {item.count !== undefined && (
                        <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] text-[#E2E4EE]">
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Sample Brief History */}
            <div className="space-y-1.5">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-widest text-[#9CA3B4]">
                Quick Samples
              </p>
              <div className="space-y-1">
                {filteredSamples.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => {
                      setRequestText(sample.text);
                      setError(null);
                    }}
                    className="flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-[#B8BED0] transition-colors duration-150 hover:bg-white/[0.05] hover:text-white"
                  >
                    <span className="truncate">{sample.label}</span>
                    <span className="ml-2 shrink-0 text-[11px] text-[#9CA3B4]">
                      {sample.channel}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Promo / Reset Card */}
          <div className="relative mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#1B1821] p-3.5">
            <div className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-[#FF6E5B]/25 blur-2xl" />
            <div className="relative space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <Sparkles className="h-3.5 w-3.5 text-[#FF6E5B]" />
                Zero-Assumption Mode
              </div>
              <p className="text-[11px] leading-relaxed text-[#8E92A4]">
                Every Confirmed and Unclear item must cite an exact substring from your request.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRequestText("");
                  setResult(null);
                  setError(null);
                }}
                className="min-h-[44px] w-full cursor-pointer rounded-xl bg-white py-2.5 text-xs font-semibold text-[#161316] transition-colors duration-150 hover:bg-white/90"
              >
                New Blank Review
              </button>
            </div>
          </div>
        </aside>

        {/* CENTER WORKSPACE: Header + Cosmic Inner Canvas + Bottom Composer */}
        <main className="flex flex-col gap-3 lg:col-span-6">
          {/* Workspace Title Bar */}
          <div className="px-1">
            <h1 className="text-lg font-semibold tracking-tight text-white sm:text-xl">
              Review with BriefReady
            </h1>
            <p className="text-xs text-[#8E92A4]">
              An evidence-grounded AI workspace that turns vague client requests into editable briefs and client questions.
            </p>
          </div>

          {/* Inner Dark Indigo Canvas Card */}
          <div className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#131222] via-[#100F19] to-[#121118] p-4 sm:p-5">
            {/* Ambient radial glow */}
            <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-96 -translate-x-1/2 rounded-full bg-[#4C4CC4]/20 blur-3xl" />

            {/* Canvas Top Header */}
            <div className="relative mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-[#4C4CC4]/40 bg-[#4C4CC4]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#B8B8FF]">
                  Quote-Grounded Output
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#4C4CC4] text-white">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </div>
                <span className="text-xs font-semibold text-white">BriefReady</span>
              </div>
              <div className="flex items-center gap-2">
                {result && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        copyText("header-q", formatQuestionsMessage(result))
                      }
                      aria-label="Copy client questions"
                      title="Copy client questions"
                      className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 p-2 text-[#D8DAE5] transition-colors duration-150 hover:bg-white/10"
                    >
                      {copiedKey === "header-q" ? (
                        <Check aria-hidden="true" className="h-4 w-4 text-[#48FFA4]" />
                      ) : (
                        <MessageSquareText aria-hidden="true" className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        copyText("header-b", formatCleanBriefMarkdown(result))
                      }
                      aria-label="Copy full Markdown brief"
                      title="Copy full Markdown brief"
                      className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 p-2 text-[#D8DAE5] transition-colors duration-150 hover:bg-white/10"
                    >
                      {copiedKey === "header-b" ? (
                        <Check aria-hidden="true" className="h-4 w-4 text-[#48FFA4]" />
                      ) : (
                        <ClipboardCopy aria-hidden="true" className="h-4 w-4" />
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Scrollable Output / Review Body */}
            <div className="relative flex-1 space-y-4 overflow-y-auto pr-1 max-h-[540px]">
              {!result ? (
                <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center px-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#4C4CC4]/40 bg-[#4C4CC4]/15 text-[#9B9BFF]">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-white">
                    Paste a vague client request below
                  </h2>
                  <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#8E92A4]">
                    Try the pre-loaded WhatsApp bakery request or pick a sample from the left sidebar, then click the white send button below to generate your brief review.
                  </p>
                </div>
              ) : (
                <>
                  {/* Quoted Source Evidence */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">
                        Quoted Source Evidence
                      </span>
                      <div className="flex items-center gap-3 text-[11px] text-[#8E92A4]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-[#48FFA4]" />
                          Confirmed
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-[#FF6E5B]" />
                          Unclear
                        </span>
                      </div>
                    </div>
                    <HighlightedSource
                      originalText={result.originalRequest}
                      confirmed={result.confirmed}
                      unclear={result.unclear}
                      activeQuote={activeQuote}
                    />
                  </div>

                  {/* Active Workspace Tab Content */}
                  {activeTab === "classification" && (
                    <div className="space-y-4 pt-1">
                      {renderClassificationGroup(
                        "Confirmed Requirements",
                        result.confirmed,
                        "mint",
                        "No explicit concrete requirements detected."
                      )}
                      {renderClassificationGroup(
                        "Unclear Wording",
                        result.unclear,
                        "amber",
                        "No subjective or ambiguous phrases flagged."
                      )}
                      {renderClassificationGroup(
                        "Missing Decisions",
                        result.missing,
                        "coral",
                        "No missing project decisions detected."
                      )}
                    </div>
                  )}

                  {activeTab === "brief" && (
                    <div className="space-y-3 rounded-2xl border border-white/10 bg-[#181622]/90 p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-white">
                          Editable Draft Brief
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            copyText("brief-tab", formatCleanBriefMarkdown(result))
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/10"
                        >
                          {copiedKey === "brief-tab" ? (
                            <Check className="h-3.5 w-3.5 text-[#48FFA4]" />
                          ) : (
                            <ClipboardCopy className="h-3.5 w-3.5" />
                          )}
                          {copiedKey === "brief-tab" ? "Copied" : "Copy Brief"}
                        </button>
                      </div>

                      {(
                        [
                          ["projectTitle", "Project Title", false],
                          ["summary", "Confirmed Scope Summary", true],
                          ["targetUsers", "Target Users", false],
                          ["timeline", "Target Timeline", false],
                          ["budgetAndHosting", "Budget & Hosting", false],
                          ["acceptanceCriteria", "Acceptance Criteria", true],
                        ] as const
                      ).map(([key, label, multiline]) => {
                        const value = result.draftBrief[key];
                        const isTbc = /to be confirmed/i.test(value);
                        return (
                          <div key={key}>
                            <div className="mb-1 flex items-center justify-between">
                              <label className="text-[11px] font-medium text-[#8E92A4]">
                                {label}
                              </label>
                              {isTbc && (
                                <span className="rounded border border-[#FF6E5B]/35 bg-[#FF6E5B]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#FF8F80]">
                                  To be confirmed
                                </span>
                              )}
                            </div>
                            {multiline ? (
                              <textarea
                                rows={2}
                                value={value}
                                onChange={(e) => updateDraftField(key, e.target.value)}
                                className="w-full rounded-xl border border-white/10 bg-[#100F17] px-3 py-2 text-xs text-white focus:border-[#4C4CC4] focus:outline-none"
                              />
                            ) : (
                              <input
                                type="text"
                                value={value}
                                onChange={(e) => updateDraftField(key, e.target.value)}
                                className="w-full rounded-xl border border-white/10 bg-[#100F17] px-3 py-2 text-xs text-white focus:border-[#4C4CC4] focus:outline-none"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeTab === "deliverables" && (
                    <div className="space-y-3 rounded-2xl border border-white/10 bg-[#181622]/90 p-4">
                      <h3 className="text-sm font-semibold text-white">
                        Editable Deliverables Checklist
                      </h3>
                      <div className="space-y-2">
                        {result.deliverables.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#100F17] px-3 py-2"
                          >
                            <button
                              type="button"
                              onClick={() => toggleDeliverable(item.id)}
                              aria-label={`Toggle ${item.title}`}
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                item.done
                                  ? "border-[#48FFA4] bg-[#48FFA4] text-[#161316]"
                                  : "border-white/25 bg-transparent"
                              }`}
                            >
                              {item.done && <Check className="h-3 w-3" />}
                            </button>
                            <input
                              type="text"
                              value={item.title}
                              onChange={(e) =>
                                updateDeliverableTitle(item.id, e.target.value)
                              }
                              className={`flex-1 bg-transparent text-xs focus:outline-none ${
                                item.done
                                  ? "text-[#6E7282] line-through"
                                  : "text-white"
                              }`}
                            />
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                item.status === "confirmed"
                                  ? "border border-[#48FFA4]/30 bg-[#48FFA4]/10 text-[#48FFA4]"
                                  : "border border-[#FF6E5B]/30 bg-[#FF6E5B]/10 text-[#FF8F80]"
                              }`}
                            >
                              {item.status === "confirmed"
                                ? "Confirmed"
                                : "To be confirmed"}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeDeliverable(item.id)}
                              aria-label="Remove deliverable"
                              className="p-1 text-[#6E7282] hover:text-[#FF6E5B]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={newDeliverableText}
                          onChange={(e) => setNewDeliverableText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") addDeliverable();
                          }}
                          placeholder="Add a deliverable item..."
                          className="flex-1 rounded-xl border border-white/10 bg-[#100F17] px-3 py-2 text-xs text-white placeholder:text-[#6E7282] focus:border-[#4C4CC4] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={addDeliverable}
                          className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#161316] hover:bg-white/90"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add
                        </button>
                      </div>
                    </div>
                  )}

                  {activeTab === "questions" && (
                    <div className="space-y-3 rounded-2xl border border-white/10 bg-[#181622]/90 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-white">
                          Prioritized Client Questions
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            copyText("questions-tab", formatQuestionsMessage(result))
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#161316] hover:bg-white/90"
                        >
                          {copiedKey === "questions-tab" ? (
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          {copiedKey === "questions-tab"
                            ? "Copied Message!"
                            : "Copy Ready-to-Send"}
                        </button>
                      </div>
                      <div className="space-y-2.5">
                        {result.clientQuestions.map((q, idx) => {
                          const badgeStyle =
                            q.priority === "high"
                              ? "border-[#FF6E5B]/35 bg-[#FF6E5B]/15 text-[#FF8F80]"
                              : q.priority === "medium"
                                ? "border-amber-400/35 bg-amber-400/15 text-amber-300"
                                : "border-white/15 bg-white/5 text-[#8E92A4]";
                          return (
                            <div
                              key={q.id}
                              className="rounded-xl border border-white/10 bg-[#100F17] p-3"
                            >
                              <div className="mb-1.5 flex items-center justify-between">
                                <span className="text-[11px] font-medium text-[#8E92A4]">
                                  Question {idx + 1}
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${badgeStyle}`}
                                >
                                  {q.priority}
                                </span>
                              </div>
                              <textarea
                                rows={2}
                                value={q.question}
                                onChange={(e) =>
                                  updateQuestionText(q.id, e.target.value)
                                }
                                className="w-full rounded-lg border border-white/10 bg-[#161316] px-2.5 py-1.5 text-xs text-white focus:border-[#4C4CC4] focus:outline-none"
                              />
                              <p className="mt-1 text-[11px] text-[#6E7282]">
                                {q.context}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Active Tool Chips + Bottom Composer */}
            <div className="relative mt-4 space-y-2.5 border-t border-white/10 pt-3">
              {/* Dashed Tool Chips */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#FF6E5B]/50 bg-[#FF6E5B]/10 px-2.5 py-1 text-[11px] font-medium text-[#FF9E91]">
                  <Zap className="h-3 w-3 text-[#FF6E5B]" />
                  Zero-Assumption Policy
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#4C4CC4]/60 bg-[#4C4CC4]/15 px-2.5 py-1 text-[11px] font-medium text-[#B8B8FF]">
                  <FileText className="h-3 w-3" />
                  Quote Verifier Active
                </span>
              </div>

              {error && (
                <p className="rounded-xl border border-[#FF6E5B]/40 bg-[#FF6E5B]/10 px-3 py-2 text-xs text-[#FFA094]">
                  {error}
                </p>
              )}

              {/* Prompt Composer Bar */}
              <div className="flex items-end gap-2.5">
                <div className="flex-1 rounded-2xl border border-white/15 bg-[#171622]/90 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] focus-within:border-[#4C4CC4]">
                  <label htmlFor="client-request-input" className="sr-only">
                    Client project request
                  </label>
                  <textarea
                    id="client-request-input"
                    value={requestText}
                    onChange={(e) => setRequestText(e.target.value)}
                    rows={3}
                    placeholder="Paste a vague WhatsApp, Slack, or email project request..."
                    className="w-full resize-none bg-transparent text-sm leading-relaxed text-white placeholder:text-[#9CA3B4] focus:outline-none"
                  />
                  <div className="mt-1.5 flex items-center justify-between border-t border-white/5 pt-1.5 text-[11px] text-[#9CA3B4]">
                    <span>{requestText.trim().length} chars</span>
                    <span>Quotes verified against pasted text</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAnalyze()}
                  disabled={isAnalyzing}
                  aria-label="Generate Brief Review"
                  title="Generate Brief Review"
                  className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-[#161316] shadow-md transition-colors duration-150 hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isAnalyzing ? (
                    <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin" />
                  ) : (
                    <ArrowUp aria-hidden="true" className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </main>

        {/* RIGHT INSPECTOR SIDEBAR: AI Module, Telemetry & Guardrails */}
        <aside className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#161316] p-4 lg:col-span-3 xl:col-span-3">
          <div className="space-y-4">
            {/* Header + Model Pill */}
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-white">AI Module</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF6E5B]/45 bg-[#FF6E5B]/10 px-2.5 py-1 text-[11px] font-medium text-[#FF8F80]">
                <Zap className="h-3 w-3 text-[#FF6E5B]" />
                {engineLabel}
              </span>
            </div>

            {/* Underline Tabs */}
            <div role="tablist" aria-label="AI Module Panels" className="flex gap-5 border-b border-white/10 text-xs font-semibold">
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "evidence"}
                onClick={() => setRightTab("evidence")}
                className={`min-h-[40px] cursor-pointer pb-2.5 transition-colors duration-150 ${
                  rightTab === "evidence"
                    ? "border-b-2 border-white text-white"
                    : "text-[#9CA3B4] hover:text-white"
                }`}
              >
                EVIDENCE
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "export"}
                onClick={() => setRightTab("export")}
                className={`min-h-[40px] cursor-pointer pb-2.5 transition-colors duration-150 ${
                  rightTab === "export"
                    ? "border-b-2 border-white text-white"
                    : "text-[#9CA3B4] hover:text-white"
                }`}
              >
                EXPORT
              </button>
            </div>

            {rightTab === "evidence" ? (
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-[#8E92A4]">
                  BriefReady runs a two-stage pipeline: structured JSON extraction followed by programmatic substring verification.
                </p>

                {/* Verification Stats */}
                <div className="rounded-xl border border-[#4C4CC4]/45 bg-[#1B192B]/60 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                      <FolderOpen className="h-3.5 w-3.5 text-[#FF6E5B]" />
                      Verification Metrics
                    </span>
                    <span className="rounded border border-[#4C4CC4]/50 bg-[#4C4CC4]/20 px-1.5 py-0.5 text-[10px] font-medium text-[#B8B8FF]">
                      Live
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="rounded-lg bg-black/25 p-2">
                      <p className="text-sm font-bold text-[#48FFA4]">
                        {result ? result.verificationStats.verifiedQuotes : "—"}
                      </p>
                      <p className="text-[10px] text-[#8E92A4]">Quotes</p>
                    </div>
                    <div className="rounded-lg bg-black/25 p-2">
                      <p className="text-sm font-bold text-white">
                        {result ? `${result.verificationStats.clarityScore}%` : "—"}
                      </p>
                      <p className="text-[10px] text-[#8E92A4]">Clarity</p>
                    </div>
                    <div className="rounded-lg bg-black/25 p-2">
                      <p className="text-sm font-bold text-[#FF8F80]">
                        {result ? result.verificationStats.downgradedItems : "—"}
                      </p>
                      <p className="text-[10px] text-[#8E92A4]">Downgraded</p>
                    </div>
                  </div>
                </div>

                {/* Guardrail Toggles */}
                <div className="space-y-3 pt-1">
                  <p className="text-xs font-semibold text-white">
                    Active Guardrails
                  </p>

                  {[
                    {
                      name: "Exact Quote Check",
                      desc: "Downgrades unverified claims to Missing.",
                      value: strictQuoteCheck,
                      toggle: () => setStrictQuoteCheck((v) => !v),
                    },
                    {
                      name: "Placeholder-First",
                      desc: "Marks unresolved fields 'To be confirmed'.",
                      value: placeholderFirst,
                      toggle: () => setPlaceholderFirst((v) => !v),
                    },
                    {
                      name: "Priority Questions",
                      desc: "Ranks client questions High / Medium / Low.",
                      value: priorityRanking,
                      toggle: () => setPriorityRanking((v) => !v),
                    },
                  ].map((rule) => (
                    <div
                      key={rule.name}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-2.5"
                    >
                      <div>
                        <p className="text-xs font-medium text-white">
                          {rule.name}
                        </p>
                        <p className="text-[11px] text-[#9CA3B4]">{rule.desc}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={rule.value}
                        onClick={rule.toggle}
                        aria-label={`Toggle ${rule.name}`}
                        className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150 ${
                          rule.value ? "bg-[#48FFA4]" : "bg-white/20"
                        }`}
                      >
                        <span
                          className={`absolute top-1 h-4 w-4 rounded-full bg-[#161316] transition-all duration-150 ${
                            rule.value ? "left-6" : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#8E92A4]">
                  Copy clean deliverables or client follow-up questions in one click.
                </p>
                <button
                  type="button"
                  disabled={!result}
                  onClick={() =>
                    result && copyText("exp-brief", formatCleanBriefMarkdown(result))
                  }
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-40"
                >
                  <span>Copy Full Markdown Brief</span>
                  <ClipboardCopy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!result}
                  onClick={() =>
                    result && copyText("exp-q", formatQuestionsMessage(result))
                  }
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-40"
                >
                  <span>Copy WhatsApp / Email Questions</span>
                  <MessageSquareText className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-white/10 pt-3 text-[11px] text-[#6E7282]">
            CodeOfDuty Hackathon • Round 2 Build
          </div>
        </aside>
      </div>
    </div>
  );
}
