"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ClipboardCopy, Download, FileText } from "lucide-react";
import type { BriefAnalysisResult } from "@/types/brief";
import { AppShell } from "@/components/AppShell";
import {
  formatCleanBriefMarkdown,
  loadActiveBrief,
  saveActiveBrief,
} from "@/lib/briefSessionStore";

export default function EditableBriefPage() {
  const [result, setResult] = useState<BriefAnalysisResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setResult(loadActiveBrief());
  }, []);

  const updateDraftField = (
    field: keyof BriefAnalysisResult["draftBrief"],
    value: string
  ) => {
    setResult((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        draftBrief: {
          ...prev.draftBrief,
          [field]: value,
        },
      };
      saveActiveBrief(updated);
      return updated;
    });
  };

  const handleCopy = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(formatCleanBriefMarkdown(result));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadMarkdown = () => {
    if (!result) return;
    const md = formatCleanBriefMarkdown(result);
    const slug = (result.clientName || result.draftBrief.projectTitle || "project")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slug || "project"}-brief.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Editable Draft Brief"
      subtitle="Placeholder-first project brief built strictly from confirmed facts. Unresolved fields remain marked 'To be confirmed'."
      activeResult={result}
    >
      {!result ? (
        <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <FileText aria-hidden="true" className="h-10 w-10 text-[#9CA3B4]" />
          <h2 className="mt-3 text-base font-semibold text-white">
            No active brief review yet
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[#9CA3B4]">
            Paste a client request on the 3-Way Review page first to generate your editable draft brief.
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
              Changes auto-save in your browser
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-[#17171A] px-3.5 py-2 text-xs font-medium text-[#F4F4F5] hover:bg-white/[0.06]"
              >
                <Download aria-hidden="true" className="h-3.5 w-3.5" />
                Download .md
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#161316] hover:bg-white/90"
              >
                {copied ? (
                  <Check aria-hidden="true" className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <ClipboardCopy aria-hidden="true" className="h-3.5 w-3.5" />
                )}
                {copied ? "Copied Markdown" : "Copy clean brief"}
              </button>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#181622]/90 p-4">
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
                    <label
                      htmlFor={`brief-${key}`}
                      className="text-xs font-medium text-[#D8DAE5]"
                    >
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
                      id={`brief-${key}`}
                      rows={3}
                      value={value}
                      onChange={(e) => updateDraftField(key, e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#100F17] px-3 py-2 text-xs leading-relaxed text-white focus:border-[#4C4CC4]"
                    />
                  ) : (
                    <input
                      id={`brief-${key}`}
                      type="text"
                      value={value}
                      onChange={(e) => updateDraftField(key, e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#100F17] px-3 py-2 text-xs text-white focus:border-[#4C4CC4]"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </AppShell>
  );
}
