"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CheckCircle2, HelpCircle, Plus, Trash2 } from "lucide-react";
import type { BriefAnalysisResult, ClientQuestion } from "@/types/brief";
import { AppShell } from "@/components/AppShell";
import {
  formatQuestionsMessage,
  loadActiveBrief,
  saveActiveBrief,
} from "@/lib/briefSessionStore";

export default function ClientQuestionsPage() {
  const [result, setResult] = useState<BriefAnalysisResult | null>(null);
  const [newQuestion, setNewQuestion] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setResult(loadActiveBrief());
  }, []);

  const updateQuestions = (next: ClientQuestion[]) => {
    setResult((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, clientQuestions: next };
      saveActiveBrief(updated);
      return updated;
    });
  };

  const addQuestion = () => {
    const trimmed = newQuestion.trim();
    if (!trimmed || !result) return;
    updateQuestions([
      ...result.clientQuestions,
      {
        id: `q-custom-${Date.now()}`,
        priority: "medium",
        question: trimmed,
        context: "Added manually during brief review",
      },
    ]);
    setNewQuestion("");
  };

  const handleCopy = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(formatQuestionsMessage(result));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AppShell
      title="Client Questions"
      subtitle="Prioritized, polite follow-up questions ready to copy into WhatsApp or email."
      activeResult={result}
    >
      {!result ? (
        <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <HelpCircle aria-hidden="true" className="h-10 w-10 text-[#9CA3B4]" />
          <h2 className="mt-3 text-base font-semibold text-white">
            No client questions generated yet
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[#9CA3B4]">
            Analyze a client request on the 3-Way Review page first to generate prioritized follow-up questions.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#161316]"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Go to 3-Way Review
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#9CA3B4]">
              {result.clientQuestions.length} questions ranked by urgency
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#161316] hover:bg-white/90"
            >
              {copied ? (
                <Check aria-hidden="true" className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              {copied ? "Copied Message!" : "Copy Ready-to-Send Message"}
            </button>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-white/10 bg-[#181622]/90 p-4">
            {result.clientQuestions.map((q, idx) => {
              const badgeStyle =
                q.priority === "high"
                  ? "border-[#FF6E5B]/35 bg-[#FF6E5B]/15 text-[#FF8F80]"
                  : q.priority === "medium"
                    ? "border-amber-400/35 bg-amber-400/15 text-amber-300"
                    : "border-white/15 bg-white/5 text-[#9CA3B4]";
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-white/10 bg-[#100F17] p-3"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#9CA3B4]">
                      Question {idx + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${badgeStyle}`}
                      >
                        {q.priority}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuestions(
                            result.clientQuestions.filter((item) => item.id !== q.id)
                          )
                        }
                        aria-label={`Remove question ${idx + 1}`}
                        className="cursor-pointer p-1 text-[#9CA3B4] hover:text-[#FF6E5B]"
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={q.question}
                    onChange={(e) =>
                      updateQuestions(
                        result.clientQuestions.map((item) =>
                          item.id === q.id
                            ? { ...item, question: e.target.value }
                            : item
                        )
                      )
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#161316] px-2.5 py-1.5 text-xs text-white focus:border-[#4C4CC4]"
                  />
                  <p className="mt-1 text-[11px] text-[#9CA3B4]">{q.context}</p>
                </div>
              );
            })}

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addQuestion();
                }}
                aria-label="Add custom client question"
                placeholder="Add another question for the client..."
                className="min-h-[44px] flex-1 rounded-xl border border-white/10 bg-[#100F17] px-3 py-2 text-xs text-white placeholder:text-[#9CA3B4] focus:border-[#4C4CC4]"
              />
              <button
                type="button"
                onClick={addQuestion}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#161316] hover:bg-white/90"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
