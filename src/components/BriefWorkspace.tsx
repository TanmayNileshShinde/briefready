"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  FileText,
  HelpCircle,
  ListChecks,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { BriefAnalysisResult, BriefItem, DeliverableItem } from "@/types/brief";
import { SAMPLE_REQUESTS } from "@/lib/sampleRequests";
import { HighlightedSource } from "@/components/HighlightedSource";

type ActiveTab = "classification" | "brief" | "deliverables" | "questions";

export function BriefWorkspace() {
  const [requestText, setRequestText] = useState(SAMPLE_REQUESTS[0].text);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BriefAnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("classification");
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [showSourceHighlights, setShowSourceHighlights] = useState(true);
  const [newDeliverableText, setNewDeliverableText] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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
      setShowSourceHighlights(true);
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

  const renderClassificationGroup = (
    title: string,
    items: BriefItem[],
    tone: "emerald" | "amber" | "rose",
    emptyLabel: string
  ) => {
    const toneMap = {
      emerald: {
        badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
        dot: "bg-emerald-500",
        quoteBg: "bg-emerald-50/70 border-emerald-200 text-emerald-950",
      },
      amber: {
        badge: "bg-amber-50 text-amber-800 border-amber-200",
        dot: "bg-amber-500",
        quoteBg: "bg-amber-50/70 border-amber-200 text-amber-950",
      },
      rose: {
        badge: "bg-rose-50 text-rose-800 border-rose-200",
        dot: "bg-rose-500",
        quoteBg: "bg-rose-50/70 border-rose-200 text-rose-950",
      },
    }[tone];

    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${toneMap.dot}`} />
            <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          </div>
          <span
            className={`rounded-full border px-2 py-0.5 text-xs font-medium ${toneMap.badge}`}
          >
            {items.length}
          </span>
        </div>

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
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
                className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-slate-900">
                    {item.title}
                  </p>
                  <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] uppercase text-slate-600">
                    {item.category}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {item.detail}
                </p>
                {item.clarificationReason && (
                  <p className="mt-1.5 text-xs font-medium text-amber-800">
                    Why clarify: {item.clarificationReason}
                  </p>
                )}
                {item.sourceQuote && (
                  <div
                    className={`mt-2 rounded-lg border px-2.5 py-1.5 font-mono text-xs ${toneMap.quoteBg}`}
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

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">
                  BriefReady
                </h1>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                  Zero-Assumption Policy
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Quote-grounded project brief review — separates Confirmed facts from Unclear wording &amp; Missing decisions
              </p>
            </div>
          </div>

          {result && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  copyText("questions", formatQuestionsMessage(result))
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {copiedKey === "questions" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <ClipboardCopy className="h-3.5 w-3.5" />
                )}
                {copiedKey === "questions" ? "Copied Questions" : "Copy Client Questions"}
              </button>
              <button
                type="button"
                onClick={() =>
                  copyText("brief", formatCleanBriefMarkdown(result))
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                {copiedKey === "brief" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <ClipboardCopy className="h-3.5 w-3.5" />
                )}
                {copiedKey === "brief" ? "Copied Full Brief" : "Copy Editable Brief"}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Side-by-Side Workspace */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Left Panel: Request Input + Quoted Source */}
        <section className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                1. Raw Client Request
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_REQUESTS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => {
                      setRequestText(sample.text);
                      setError(null);
                    }}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={requestText}
              onChange={(e) => setRequestText(e.target.value)}
              rows={7}
              placeholder="Paste a vague WhatsApp, Slack, or email request here..."
              className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />

            {error && (
              <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </p>
            )}

            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                {requestText.trim().length} characters
              </span>
              <button
                type="button"
                onClick={() => handleAnalyze()}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-800 disabled:opacity-60"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Reviewing Brief...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Brief Review
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quoted Source Highlights */}
          {result && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Quoted Source Evidence
                </h2>
                <button
                  type="button"
                  onClick={() => setShowSourceHighlights((v) => !v)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  {showSourceHighlights ? "Hide highlights" : "Show highlights"}
                </button>
              </div>

              {showSourceHighlights && (
                <>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                      Confirmed quote
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                      Unclear / vague wording
                    </span>
                  </div>
                  <HighlightedSource
                    originalText={result.originalRequest}
                    confirmed={result.confirmed}
                    unclear={result.unclear}
                    activeQuote={activeQuote}
                  />
                </>
              )}

              {/* Verification Telemetry */}
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm">
                <div>
                  <p className="text-lg font-bold text-slate-900">
                    {result.verificationStats.verifiedQuotes}
                  </p>
                  <p className="text-[11px] text-slate-500">Verified Quotes</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-900">
                    {result.verificationStats.clarityScore}%
                  </p>
                  <p className="text-[11px] text-slate-500">Brief Clarity</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-900 capitalize">
                    {result.engine}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {result.verificationStats.downgradedItems > 0
                      ? `${result.verificationStats.downgradedItems} downgraded`
                      : "0 hallucinations"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right Panel: Structured Review, Editable Brief, Deliverables & Client Questions */}
        <section className="lg:col-span-7">
          {!result ? (
            <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                <FileText className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                Paste a request and click &ldquo;Generate Brief Review&rdquo;
              </h2>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
                BriefReady extracts only what is explicitly confirmed, flags vague terms like
                &ldquo;modern&rdquo; or &ldquo;ASAP&rdquo;, lists missing decisions as{" "}
                <span className="font-semibold text-slate-700">To be confirmed</span>, and
                prepares prioritized questions for your client.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Navigation Tabs */}
              <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
                <button
                  type="button"
                  onClick={() => setActiveTab("classification")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                    activeTab === "classification"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  3-Way Review (
                  {result.confirmed.length +
                    result.unclear.length +
                    result.missing.length}
                  )
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("brief")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                    activeTab === "brief"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Editable Brief
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("deliverables")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                    activeTab === "deliverables"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <ListChecks className="h-3.5 w-3.5" />
                  Deliverables ({result.deliverables.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("questions")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                    activeTab === "questions"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  Client Questions ({result.clientQuestions.length})
                </button>
              </div>

              {/* Tab 1: 3-Way Classification */}
              {activeTab === "classification" && (
                <div className="space-y-5">
                  {renderClassificationGroup(
                    "Confirmed Requirements (Quote-Grounded)",
                    result.confirmed,
                    "emerald",
                    "No explicit concrete requirements detected."
                  )}
                  {renderClassificationGroup(
                    "Unclear Wording (Needs Clarification)",
                    result.unclear,
                    "amber",
                    "No subjective or ambiguous phrases flagged."
                  )}
                  {renderClassificationGroup(
                    "Missing Decisions (To Be Confirmed)",
                    result.missing,
                    "rose",
                    "No missing project decisions detected."
                  )}
                </div>
              )}

              {/* Tab 2: Editable Draft Brief */}
              {activeTab === "brief" && (
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Editable Draft Brief (Placeholder-First)
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        copyText("brief-tab", formatCleanBriefMarkdown(result))
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {copiedKey === "brief-tab" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <ClipboardCopy className="h-3.5 w-3.5" />
                      )}
                      {copiedKey === "brief-tab" ? "Copied" : "Copy Markdown"}
                    </button>
                  </div>

                  {(
                    [
                      ["projectTitle", "Project Title", false],
                      ["summary", "Confirmed Scope Summary", true],
                      ["targetUsers", "Target Users / Audience", false],
                      ["timeline", "Target Timeline & Milestones", false],
                      ["budgetAndHosting", "Budget, Domain & Hosting", false],
                      ["acceptanceCriteria", "Acceptance Criteria & Sign-off", true],
                    ] as const
                  ).map(([key, label, multiline]) => {
                    const value = result.draftBrief[key];
                    const isTbc = /to be confirmed/i.test(value);
                    return (
                      <div key={key}>
                        <div className="mb-1 flex items-center justify-between">
                          <label className="text-xs font-medium text-slate-700">
                            {label}
                          </label>
                          {isTbc && (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 border border-amber-200">
                              To be confirmed
                            </span>
                          )}
                        </div>
                        {multiline ? (
                          <textarea
                            rows={2}
                            value={value}
                            onChange={(e) => updateDraftField(key, e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                          />
                        ) : (
                          <input
                            type="text"
                            value={value}
                            onChange={(e) => updateDraftField(key, e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Tab 3: Editable Deliverables Checklist */}
              {activeTab === "deliverables" && (
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Editable Deliverables Checklist
                  </h2>

                  <div className="space-y-2">
                    {result.deliverables.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2"
                      >
                        <button
                          type="button"
                          onClick={() => toggleDeliverable(item.id)}
                          aria-label={`Toggle ${item.title}`}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                            item.done
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {item.done && <Check className="h-3.5 w-3.5" />}
                        </button>
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) =>
                            updateDeliverableTitle(item.id, e.target.value)
                          }
                          className={`flex-1 bg-transparent text-sm focus:outline-none ${
                            item.done
                              ? "text-slate-400 line-through"
                              : "text-slate-900"
                          }`}
                        />
                        <span
                          className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-medium ${
                            item.status === "confirmed"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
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
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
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
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addDeliverable}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
                    >
                      <Plus className="h-4 w-4" />
                      Add
                    </button>
                  </div>
                </div>
              )}

              {/* Tab 4: Prioritized Client Questions */}
              {activeTab === "questions" && (
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        Prioritized Client Questions
                      </h2>
                      <p className="text-xs text-slate-500">
                        Edit any question below, then copy directly into WhatsApp or email.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyText("questions-tab", formatQuestionsMessage(result))
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                    >
                      {copiedKey === "questions-tab" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      {copiedKey === "questions-tab"
                        ? "Copied Message!"
                        : "Copy Ready-to-Send Message"}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {result.clientQuestions.map((q, idx) => {
                      const badgeStyle =
                        q.priority === "high"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : q.priority === "medium"
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : "bg-slate-100 text-slate-700 border-slate-200";
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
                        >
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-500">
                              Question {idx + 1}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${badgeStyle}`}
                            >
                              {q.priority} priority
                            </span>
                          </div>
                          <textarea
                            rows={2}
                            value={q.question}
                            onChange={(e) =>
                              updateQuestionText(q.id, e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                          />
                          <p className="mt-1.5 text-[11px] text-slate-500">
                            {q.context}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
