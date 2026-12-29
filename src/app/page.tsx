"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  FileText,
  Loader2,
} from "lucide-react";
import type { BriefAnalysisResult, BriefItem } from "@/types/brief";
import { SAMPLE_REQUESTS } from "@/lib/sampleRequests";
import { HighlightedSource } from "@/components/HighlightedSource";
import { AppShell } from "@/components/AppShell";
import {
  loadActiveBrief,
  saveActiveBrief,
  saveToBriefLibrary,
} from "@/lib/briefSessionStore";

export default function ReviewStudioPage() {
  const [requestText, setRequestText] = useState(SAMPLE_REQUESTS[0].text);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BriefAnalysisResult | null>(null);
  const [activeQuote, setActiveQuote] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadActiveBrief();
    if (saved) {
      setResult(saved);
      setRequestText(saved.originalRequest);
    }
  }, []);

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
      const typed = data as BriefAnalysisResult;
      setResult(typed);
      saveActiveBrief(typed);
      saveToBriefLibrary(typed);
    } catch {
      setError("Network error while analyzing request. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const renderClassificationGroup = (
    title: string,
    items: BriefItem[],
    tone: "mint" | "amber" | "coral",
    emptyLabel: string
  ) => {
    const toneStyles = {
      mint: {
        dot: "bg-emerald-400",
        pill: "text-emerald-300",
        quote: "border-emerald-500/20 bg-emerald-500/5 text-emerald-200",
      },
      amber: {
        dot: "bg-amber-400",
        pill: "text-amber-300",
        quote: "border-amber-500/20 bg-amber-500/5 text-amber-200",
      },
      coral: {
        dot: "bg-rose-400",
        pill: "text-rose-300",
        quote: "border-rose-500/20 bg-rose-500/5 text-rose-200",
      },
    }[tone];

    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${toneStyles.dot}`} />
            <h3 className="text-xs font-medium text-[#F4F4F5]">
              {title}
            </h3>
          </div>
          <span className={`font-mono text-xs tabular-nums ${toneStyles.pill}`}>
            {items.length}
          </span>
        </div>

        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5 text-xs text-[#8E92A0]">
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
                className="rounded-xl border border-white/[0.08] bg-[#1C1C21] p-3.5 transition-colors duration-150 hover:border-white/20"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-[#F4F4F5]">{item.title}</p>
                  <span className="shrink-0 font-mono text-[11px] capitalize text-[#8E92A0]">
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

  return (
    <AppShell
      title="Review with BriefReady"
      subtitle="An evidence-grounded AI workspace that turns vague client requests into editable briefs and client questions."
      activeResult={result}
      onSelectSample={(text) => {
        setRequestText(text);
        setError(null);
      }}
      onResetBlank={() => {
        setRequestText("");
        setResult(null);
        saveActiveBrief(null);
        setError(null);
      }}
    >
      {/* Scrollable Output Body */}
      <div className="flex-1 space-y-4 overflow-y-auto pr-1 max-h-[520px]">
        {!result ? (
          <div className="flex h-full min-h-[300px] flex-col items-center justify-center px-4 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#1C1C21] text-[#A1A5B5]">
              <FileText aria-hidden="true" className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <h2 className="mt-4 text-sm font-medium text-[#F4F4F5]">
              Paste a client request below
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#A1A5B5]">
              Use the pre-loaded WhatsApp bakery request or pick a sample from the sidebar, then submit to generate a quote-grounded brief review.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">
                  Quoted Source Evidence
                </span>
                <div className="flex items-center gap-3 text-[11px] text-[#9CA3B4]">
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

            {/* Quick Page Jump Pills */}
            <div className="flex flex-wrap gap-2">
              <Link
                href="/brief"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              >
                Open Editable Brief
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/deliverables"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              >
                Deliverables ({result.deliverables.length})
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/questions"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              >
                Client Questions ({result.clientQuestions.length})
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </div>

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
          </>
        )}
      </div>

      {/* Bottom Composer */}
      <div className="mt-4 space-y-2.5 border-t border-white/[0.08] pt-3">
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#8E92A0]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#5B6BFF]" />
            Zero-assumption policy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Substring quote check
          </span>
        </div>

        {error && (
          <p className="rounded-xl border border-[#FF6E5B]/40 bg-[#FF6E5B]/10 px-3 py-2 text-xs text-[#FFA094]">
            {error}
          </p>
        )}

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
    </AppShell>
  );
}
